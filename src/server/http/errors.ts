/** Lỗi có chủ đích, thông báo được hiện thẳng cho người dùng. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, field?: string) => new AppError(400, message, field);
export const unauthorized = () => new AppError(401, "Bạn cần đăng nhập");
export const forbidden = () => new AppError(403, "Bạn không có quyền làm việc này");
export const notFound = (what: string) => new AppError(404, `Không tìm thấy ${what}`);
export const conflict = (message: string, field?: string) => new AppError(409, message, field);
