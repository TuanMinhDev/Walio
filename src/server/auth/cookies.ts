/** Tên và thời hạn hai cookie đăng nhập. Không phụ thuộc gì để proxy.ts dùng được. */
export const ACCESS_COOKIE = "stc_token";
export const REFRESH_COOKIE = "stc_refresh";
/** Khi admin đang "xem app như người dùng": cất refresh token của admin ở đây để bấm Thoát là về lại admin, không cần đăng nhập lại. */
export const ADMIN_RETURN_COOKIE = "stc_admin_back";
/** Token truy cập sống ngắn: lộ ra cũng chỉ dùng được ít phút. */
export const ACCESS_MINUTES = 15;
/** Refresh token: mỗi lần làm mới được thêm 30 ngày, nên chỉ phải đăng nhập lại khi bỏ app quá 30 ngày. */
export const REFRESH_DAYS = 30;

/** httpOnly: JS trên trang không đọc được. Đặt COOKIE_SECURE=false nếu chạy bản production qua http trong mạng nội bộ. */
export const cookieOptions = (expires: Date) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
  path: "/",
  expires,
});
