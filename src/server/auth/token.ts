import { jwtVerify, SignJWT } from "jose";

const MIN_SECRET_LENGTH = 32;
const ISSUER = "so-thu-chi";

/** Người giữ token: id tài khoản và số phiên bản token hiện tại của tài khoản đó. */
export type TokenOwner = { id: number; tokenVersion: number };

/** Lỗi khi JWT_SECRET trong .env chưa đặt hoặc quá ngắn, null là ổn. */
export function jwtSecretProblem() {
  const secret = process.env.JWT_SECRET ?? "";
  if (!secret) return "Thiếu JWT_SECRET trong .env. Tạo bằng: openssl rand -base64 48";
  if (secret.length < MIN_SECRET_LENGTH) return `JWT_SECRET trong .env cần ít nhất ${MIN_SECRET_LENGTH} ký tự.`;
  return null;
}

/** Khóa ký JWT. Đổi JWT_SECRET là mọi người phải đăng nhập lại. */
function key() {
  const problem = jwtSecretProblem();
  if (problem) throw new Error(problem);
  return new TextEncoder().encode(process.env.JWT_SECRET);
}

export async function signToken({ id, tokenVersion }: TokenOwner, expiresAt: Date) {
  return new SignJWT({ ver: tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(id))
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(key());
}

/** Token đúng chữ ký, đúng nơi phát, còn hạn thì trả về chủ token, sai bất cứ gì thì null. */
export async function readToken(token: string): Promise<TokenOwner | null> {
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], issuer: ISSUER });
    const id = Number(payload.sub);
    return Number.isInteger(id) && id > 0 && Number.isInteger(payload.ver) ? { id, tokenVersion: payload.ver as number } : null;
  } catch {
    return null;
  }
}
