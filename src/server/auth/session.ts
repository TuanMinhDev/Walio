import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import type { CurrentUser } from "@/lib/types";
import { fromDbDate } from "@/lib/dates";
import { planOf } from "@/lib/plans";
import { db } from "../db";
import { ACCESS_COOKIE, cookieOptions, REFRESH_COOKIE } from "./cookies";
import { revokeSession, sessionIdOf, startSession, type Issued } from "./sessions";
import { readToken, type TokenOwner } from "./token";

/** Đặt hai cookie: token truy cập ngắn hạn và refresh token (null là giữ nguyên cookie refresh đang có). */
export async function setSessionCookies({ access, accessExpires, refresh, refreshExpires }: Issued) {
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, access, cookieOptions(accessExpires));
  if (refresh) jar.set(REFRESH_COOKIE, refresh, cookieOptions(refreshExpires));
}

/** Đăng nhập, đăng ký hoặc đổi mật khẩu xong: mở phiên mới cho thiết bị này. */
export async function createSession(owner: TokenOwner) {
  await setSessionCookies(await startSession(owner, (await headers()).get("user-agent") ?? ""));
}

/** Đăng xuất máy này: đóng phiên trong DB để refresh token không dùng lại được. Muốn đăng xuất mọi máy thì đổi mật khẩu. */
export async function destroySession() {
  const jar = await cookies();
  const id = sessionIdOf(jar.get(REFRESH_COOKIE)?.value);
  if (id) await revokeSession(id);
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

/** Kiểm JWT, rồi đọc tài khoản trong DB để quyền và tên luôn mới, token cũ sau khi đổi mật khẩu bị từ chối. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const claim = token ? await readToken(token) : null;
  if (!claim) return null;
  const user = await db.user.findUnique({
    where: { id: claim.id },
    select: { id: true, email: true, username: true, phone: true, name: true, birthday: true, gender: true, avatar: true, role: true, currency: true, timezone: true, tokenVersion: true, planTier: true, planUntil: true, planTrial: true },
  });
  if (!user || user.tokenVersion !== claim.tokenVersion) return null;
  // Admin đang xem app như người dùng: kèm tên admin để hiện thanh báo. Admin đó bị xóa thì coi như phiên thường.
  const impersonator = claim.imp
    ? await db.user.findFirst({ where: { id: claim.imp, role: "admin" }, select: { id: true, name: true } })
    : null;
  const { id, email, username, phone, name, gender, avatar, role, currency, timezone, birthday } = user;
  return { id, email, username, phone, name, gender, avatar, role, currency, timezone, birthday: birthday ? fromDbDate(birthday) : null, impersonator, plan: planOf(user) };
});
