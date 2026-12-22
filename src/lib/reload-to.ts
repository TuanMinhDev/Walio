/**
 * Mở trang bằng cách tải lại hoàn toàn, không điều hướng mềm. Dùng khi vào hoặc ra tài khoản,
 * để bộ nhớ của trình duyệt không còn dữ liệu của người trước.
 */
export function reloadTo(path: string) {
  window.location.assign(path);
}
