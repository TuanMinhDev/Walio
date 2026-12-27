import QRCode from "qrcode";

/**
 * Mã QR chuyển khoản chuẩn VietQR (EMVCo, Napas 247): app ngân hàng nào ở Việt Nam quét cũng ra đúng tài khoản,
 * số tiền và nội dung. Tự dựng chuỗi trong máy chủ, không gọi dịch vụ ngoài.
 */
const field = (id: string, value: string) => `${id}${String(value.length).padStart(2, "0")}${value}`;

/** CRC-16/CCITT-FALSE: đa thức 0x1021, bắt đầu 0xFFFF, như EMVCo quy định. */
export function crc16(text: string) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

type Transfer = { bin: string; account: string; amount: number; content: string };

/** Chuỗi trong mã QR. content chỉ nên có chữ không dấu và số: ngân hàng bỏ dấu tiếng Việt. */
export function vietQrPayload({ bin, account, amount, content }: Transfer) {
  const beneficiary = field("00", bin) + field("01", account);
  const napas = field("00", "A000000727") + field("01", beneficiary) + field("02", "QRIBFTTA");
  const body =
    field("00", "01") + // phiên bản
    field("01", "12") + // mã dùng một lần, có số tiền
    field("38", napas) +
    field("53", "704") + // VND
    field("54", String(amount)) +
    field("58", "VN") +
    field("62", field("08", content)) +
    "6304";
  return body + crc16(body);
}

/** Ảnh PNG của mã QR, dạng data URL để hiện thẳng và lưu về máy. */
export const vietQrImage = (transfer: Transfer) => QRCode.toDataURL(vietQrPayload(transfer), { errorCorrectionLevel: "M", margin: 2, width: 420 });
