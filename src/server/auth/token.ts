import { jwtVerify, SignJWT } from "jose";

const MIN_SECRET_LENGTH = 32;
const ISSUER = "so-thu-chi";

/** Người giữ token: id tài khoản và số phiên bản token hiện tại của tài khoản đó. */
export type TokenOwner = { id: number; tokenVersion: number };
/**
 * Chủ token kèm phiên đăng nhập đã phát ra nó. Token cũ (trước khi có refresh token) không có sid.
 * imp: khi admin "xem app như người dùng", đây là id admin đang mượn phiên — để hiện thanh báo và biết ai đang xem.
 */
export type TokenClaim = TokenOwner & { sid?: string; imp?: number };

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

export async function signToken({ id, tokenVersion, sid, imp }: TokenClaim, expiresAt: Date) {
  return new SignJWT({ ver: tokenVersion, ...(sid ? { sid } : {}), ...(imp ? { imp } : {}) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(id))
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(key());
}

/** Token đúng chữ ký, đúng nơi phát, còn hạn thì trả về chủ token, sai bất cứ gì thì null. */
export async function readToken(token: string): Promise<TokenClaim | null> {
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], issuer: ISSUER });
    const id = Number(payload.sub);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(payload.ver)) return null;
    return {
      id,
      tokenVersion: payload.ver as number,
      ...(typeof payload.sid === "string" ? { sid: payload.sid } : {}),
      ...(Number.isInteger(payload.imp) ? { imp: payload.imp as number } : {}),
    };
  } catch {
    return null;
  }
}

/** Thử thách passkey vừa phát, ký lại để cất trong cookie 5 phút. purpose tách lượt bật Face ID với lượt đăng nhập. */
export type PasskeyChallenge = { challenge: string; purpose: "register" | "login"; userId?: number };

export async function signChallenge(data: PasskeyChallenge, expiresAt: Date) {
  return new SignJWT({ ...data }).setProtectedHeader({ alg: "HS256" }).setIssuer(`${ISSUER}/passkey`).setExpirationTime(expiresAt).sign(key());
}

export async function readChallenge(token: string, purpose: PasskeyChallenge["purpose"]): Promise<PasskeyChallenge | null> {
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], issuer: `${ISSUER}/passkey` });
    if (payload.purpose !== purpose || typeof payload.challenge !== "string") return null;
    return { challenge: payload.challenge, purpose, ...(typeof payload.userId === "number" ? { userId: payload.userId } : {}) };
  } catch {
    return null;
  }
}
