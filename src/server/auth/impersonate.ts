import "server-only";
import { cookies, headers } from "next/headers";
import { db } from "../db";
import { badRequest, conflict, notFound } from "../http/errors";
import { ACCESS_COOKIE, ADMIN_RETURN_COOKIE, cookieOptions, REFRESH_COOKIE } from "./cookies";
import { setSessionCookies } from "./session";
import { refreshSession, revokeSession, sessionIdOf, startSession } from "./sessions";

/**
 * Admin "xem app như người dùng" để kiểm tra, không cần mật khẩu của họ.
 * Phiên admin không bị đóng: refresh token của admin được cất trong cookie ADMIN_RETURN_COOKIE,
 * cookie đăng nhập đổi sang một phiên mới mang danh người dùng và có dấu impersonatedById = id admin.
 * Bấm Thoát: đóng phiên mượn rồi trả lại cookie admin từ chỗ cất, nên admin về thẳng trang quản trị.
 */

/** Bắt đầu mượn phiên. adminId phải là admin đang đăng nhập (route đã chặn bằng adminApi). Trả tên người được xem. */
export async function startImpersonation(adminId: number, targetId: number): Promise<{ name: string }> {
  if (targetId === adminId) throw badRequest("Không thể tự xem tài khoản của mình.");
  const target = await db.user.findUnique({ where: { id: targetId }, select: { id: true, name: true, role: true, tokenVersion: true } });
  if (!target) throw notFound("tài khoản");
  if (target.role !== "user") throw badRequest("Chỉ xem được tài khoản người dùng.");

  const jar = await cookies();
  const adminRefresh = jar.get(REFRESH_COOKIE)?.value;
  if (!adminRefresh) throw conflict("Phiên admin đã hết hạn, đăng nhập lại rồi thử lại.");

  // Mở phiên mượn cho người dùng, đánh dấu id admin. Cookie đăng nhập trỏ sang phiên này.
  const issued = await startSession({ id: target.id, tokenVersion: target.tokenVersion }, (await headers()).get("user-agent") ?? "", adminId);
  await setSessionCookies(issued);
  // Cất refresh token của admin để Thoát là về lại; sống bằng đúng hạn phiên mượn.
  jar.set(ADMIN_RETURN_COOKIE, adminRefresh, cookieOptions(issued.refreshExpires));
  return { name: target.name };
}

/** Thoát khỏi "xem app như người dùng": đóng phiên mượn, trả lại phiên admin. true nếu đã về admin. */
export async function stopImpersonation(): Promise<boolean> {
  const jar = await cookies();
  const back = jar.get(ADMIN_RETURN_COOKIE)?.value;
  jar.delete(ADMIN_RETURN_COOKIE);

  // Đóng phiên mượn để refresh token của nó không dùng lại được.
  const borrowed = sessionIdOf(jar.get(REFRESH_COOKIE)?.value);
  if (borrowed) await revokeSession(borrowed);

  const issued = back ? await refreshSession(back) : null;
  if (!issued) {
    // Không trả lại được (admin đổi mật khẩu, hết hạn…): xóa cookie, admin đăng nhập lại.
    jar.delete(ACCESS_COOKIE);
    jar.delete(REFRESH_COOKIE);
    return false;
  }
  await setSessionCookies({ ...issued, refresh: issued.refresh ?? back! });
  return true;
}
