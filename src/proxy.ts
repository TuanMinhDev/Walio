import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/server/auth/cookies";
import { readToken } from "@/server/auth/token";

/**
 * Kiểm nhanh khi mở trang: token truy cập (15 phút) đã hết mà còn refresh token thì chuyển qua /api/auth/refresh
 * để làm mới rồi quay lại đúng trang. Chỉ kiểm chữ ký JWT, không đọc DB; quyền thật vẫn kiểm ở trang và API.
 * API không qua đây: lib/api.ts tự làm mới khi gặp 401.
 */
export async function proxy(request: NextRequest) {
  if (request.method !== "GET" || !request.cookies.has(REFRESH_COOKIE)) return NextResponse.next();
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (access && (await readToken(access))) return NextResponse.next();
  const url = request.nextUrl;
  const params = new URLSearchParams(url.searchParams);
  params.delete("_rsc");
  const next = url.pathname + (params.size ? `?${params}` : "");
  return NextResponse.redirect(new URL(`/api/auth/refresh?next=${encodeURIComponent(next)}`, request.url));
}

export const config = {
  matcher: ["/((?!api/|_next/|stickers/|avatars/|icons/|favicon\\.ico|icon\\.svg|apple-touch-icon|manifest\\.webmanifest|sw\\.js).*)"],
};
