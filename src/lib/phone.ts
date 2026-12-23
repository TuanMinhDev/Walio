/** Số điện thoại Việt Nam dạng lưu trong DB: 10 số, bắt đầu bằng 0. */
export const PHONE_RE = /^0\d{9}$/;

/** Bỏ khoảng trắng, dấu chấm, gạch; +84 hoặc 84 ở đầu đổi thành 0. "+84 941 813 153" thành "0941813153". */
export function normalizePhone(text: string) {
  const digits = text.trim().replace(/[\s.\-()]/g, "");
  if (digits.startsWith("+84")) return `0${digits.slice(3)}`;
  if (/^84\d{9}$/.test(digits)) return `0${digits.slice(2)}`;
  return digits;
}
