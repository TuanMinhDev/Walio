import "server-only";
import { cookies } from "next/headers";
import { badRequest } from "../http/errors";
import { cookieOptions } from "./cookies";
import { readChallenge, signChallenge, type PasskeyChallenge } from "./token";

/** Thử thách passkey nằm trong cookie ký sẵn, chỉ gửi kèm các đường /api/auth/passkeys, dùng một lần, sống 5 phút. */
const COOKIE = "stc_passkey";
const PATH = "/api/auth/passkeys";
const LIFETIME_MS = 5 * 60_000;

export async function keepChallenge(data: PasskeyChallenge) {
  const expires = new Date(Date.now() + LIFETIME_MS);
  (await cookies()).set(COOKIE, await signChallenge(data, expires), { ...cookieOptions(expires), path: PATH });
}

/** Lấy ra rồi xóa luôn, để không dùng lại được. */
export async function takeChallenge(purpose: PasskeyChallenge["purpose"]) {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  jar.set(COOKIE, "", { ...cookieOptions(new Date(0)), path: PATH });
  const data = token ? await readChallenge(token, purpose) : null;
  if (!data) throw badRequest("Lượt quét khuôn mặt đã hết giờ, bạn bấm lại nhé");
  return data;
}
