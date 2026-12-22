import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { CurrentUser } from "@/lib/types";
import { db } from "../db";
import { readToken, signToken, type TokenOwner } from "./token";

const COOKIE = "stc_token";
const LIFETIME_DAYS = 30;

/** Ký JWT và đặt vào cookie httpOnly, JS trên trang không đọc được. */
export async function createSession(owner: TokenOwner) {
  const expiresAt = new Date(Date.now() + LIFETIME_DAYS * 86_400_000);
  (await cookies()).set(COOKIE, await signToken(owner, expiresAt), {
    httpOnly: true,
    sameSite: "lax",
    // Đặt COOKIE_SECURE=false nếu chạy bản production qua http trong mạng nội bộ.
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
    path: "/",
    expires: expiresAt,
  });
}

/** Đăng xuất máy này. Muốn đăng xuất mọi máy thì đổi mật khẩu. */
export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

/** Kiểm JWT, rồi đọc tài khoản trong DB để quyền và tên luôn mới, token cũ sau khi đổi mật khẩu bị từ chối. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  const claim = token ? await readToken(token) : null;
  if (!claim) return null;
  const user = await db.user.findUnique({
    where: { id: claim.id },
    select: { id: true, email: true, username: true, name: true, role: true, currency: true, timezone: true, tokenVersion: true },
  });
  if (!user) return null;
  const { tokenVersion, ...current } = user;
  return tokenVersion === claim.tokenVersion ? current : null;
});
