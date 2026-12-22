import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { jwtSecretProblem } from "./auth/token";

/**
 * Mã hóa khóa bí mật trước khi ghi vào DB: khóa Gemini, link DB riêng, khóa Cloudinary.
 * Khóa mã hóa suy ra từ JWT_SECRET, nên lộ DB thôi thì chưa lộ khóa.
 * Đổi JWT_SECRET thì các khóa đã lưu không đọc được nữa, admin phải nhập lại.
 */
const VERSION = "v1";

function key() {
  const problem = jwtSecretProblem();
  if (problem) throw new Error(problem);
  return Buffer.from(hkdfSync("sha256", process.env.JWT_SECRET!, "so-thu-chi", "secrets-v1", 32));
}

export function seal(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `${VERSION}.${Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64")}`;
}

/** null khi chuỗi hỏng hoặc được mã hóa bằng JWT_SECRET khác. */
export function unseal(sealed: string): string | null {
  const [version, data] = sealed.split(".");
  if (version !== VERSION || !data) return null;
  try {
    const raw = Buffer.from(data, "base64");
    const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/** Bốn ký tự cuối, để nhận ra khóa mà không lộ khóa. */
export const hintOf = (secret: string) => `…${secret.slice(-4)}`;
