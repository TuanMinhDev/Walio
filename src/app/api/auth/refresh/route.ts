import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/server/auth/cookies";
import { setSessionCookies } from "@/server/auth/session";
import { refreshSession } from "@/server/auth/sessions";
import { unauthorized } from "@/server/http/errors";
import { publicApi } from "@/server/http/handler";

/** Đổi refresh token lấy token truy cập mới. Không được thì xóa cả hai cookie để không thử lại mãi. */
async function refresh() {
  const jar = await cookies();
  const cookie = jar.get(REFRESH_COOKIE)?.value;
  const issued = cookie ? await refreshSession(cookie) : null;
  if (issued) await setSessionCookies(issued);
  else {
    jar.delete(ACCESS_COOKIE);
    jar.delete(REFRESH_COOKIE);
  }
  return issued !== null;
}

/** Chỉ quay về đường dẫn trong chính ứng dụng, không cho chuyển sang trang web khác. */
const safeNext = (next: string | null) => (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/tong-quan");

/** Mở trang khi token truy cập đã hết hạn: proxy.ts chuyển tới đây, làm mới xong thì quay lại trang đang mở. */
export async function GET(req: NextRequest) {
  const ok = await refresh().catch(() => false);
  return NextResponse.redirect(new URL(ok ? safeNext(req.nextUrl.searchParams.get("next")) : "/dang-nhap", req.url));
}

/** Trang đang mở gọi API bị 401: lib/api.ts gọi vào đây rồi gửi lại yêu cầu. */
export const POST = publicApi({}, async () => {
  if (!(await refresh())) throw unauthorized();
});
