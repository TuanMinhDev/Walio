import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "../db";
import { ACCESS_MINUTES, REFRESH_DAYS } from "./cookies";
import { signToken, type TokenOwner } from "./token";

/**
 * Phiên đăng nhập có refresh token. Cookie refresh là "<id phiên>.<bí mật>", DB chỉ giữ mã băm của bí mật.
 * Mỗi lần làm mới thì đổi bí mật mới (xoay vòng). Bí mật vừa bị thay còn dùng được trong GRACE_MS cho các yêu cầu
 * đang chạy song song; quá thời gian đó mà vẫn có người dùng nó thì coi như bị lộ và khóa luôn phiên.
 */
export const GRACE_MS = 60_000;
const DAY_MS = 86_400_000;

export type Issued = { access: string; accessExpires: Date; refresh: string | null; refreshExpires: Date };

const hash = (secret: string) => createHash("sha256").update(secret).digest("hex");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const newSecret = () => randomBytes(32).toString("base64url");

async function issueAccess(owner: TokenOwner, sid: string, imp?: number | null) {
  const accessExpires = new Date(Date.now() + ACCESS_MINUTES * 60_000);
  return { access: await signToken({ ...owner, sid, imp: imp ?? undefined }, accessExpires), accessExpires };
}

/**
 * Đăng nhập hoặc đăng ký xong: mở một phiên mới cho thiết bị này.
 * imp (chỉ khi admin xem app như người dùng): id admin mượn phiên, đánh dấu phiên và mọi token nó phát ra.
 */
export async function startSession(owner: TokenOwner, userAgent = "", imp?: number): Promise<Issued> {
  const id = randomBytes(16).toString("hex");
  const secret = newSecret();
  const refreshExpires = new Date(Date.now() + REFRESH_DAYS * DAY_MS);
  await db.session.create({ data: { id, userId: owner.id, tokenHash: hash(secret), expiresAt: refreshExpires, userAgent: userAgent.slice(0, 255), impersonatedById: imp ?? null } });
  return { ...(await issueAccess(owner, id, imp)), refresh: `${id}.${secret}`, refreshExpires };
}

/** Đổi refresh token lấy token truy cập mới. null: token sai, hết hạn, phiên đã đóng hoặc tài khoản không còn. */
export async function refreshSession(cookie: string): Promise<Issued | null> {
  const [id, secret] = cookie.split(".");
  if (!id || !secret || id.length > 32) return null;
  const session = await db.session.findUnique({ where: { id }, include: { user: { select: { tokenVersion: true } } } });
  const now = Date.now();
  if (!session || session.revokedAt || session.expiresAt.getTime() <= now) return null;
  const owner = { id: session.userId, tokenVersion: session.user.tokenVersion };
  // Phiên admin đang mượn: giữ dấu này qua mỗi lần làm mới để thanh báo không mất sau 15 phút.
  const imp = session.impersonatedById;
  const presented = hash(secret);

  if (same(presented, session.tokenHash)) {
    const next = newSecret();
    const refreshExpires = new Date(now + REFRESH_DAYS * DAY_MS);
    // Chỉ đổi khi token trong DB vẫn là token vừa đưa: hai yêu cầu cùng lúc thì một cái xoay, cái kia rơi vào nhánh dưới.
    const { count } = await db.session.updateMany({
      where: { id, tokenHash: session.tokenHash, revokedAt: null },
      data: { tokenHash: hash(next), prevHash: session.tokenHash, rotatedAt: new Date(now), expiresAt: refreshExpires },
    });
    if (count === 1) return { ...(await issueAccess(owner, id, imp)), refresh: `${id}.${next}`, refreshExpires };
    return refreshSession(cookie);
  }
  if (session.prevHash && same(presented, session.prevHash)) {
    // Yêu cầu chạy song song với lần xoay vừa rồi: cho token truy cập, giữ nguyên cookie refresh mà trình duyệt vừa nhận.
    if (session.rotatedAt && now - session.rotatedAt.getTime() <= GRACE_MS) return { ...(await issueAccess(owner, id, imp)), refresh: null, refreshExpires: session.expiresAt };
    await revokeSession(id);
  }
  return null;
}

export const sessionIdOf = (cookie: string | undefined) => cookie?.split(".")[0] || null;

/** Đăng xuất một thiết bị. */
export async function revokeSession(id: string) {
  await db.session.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } });
}

/** Đổi mật khẩu hoặc admin đặt lại mật khẩu: mọi thiết bị đều phải đăng nhập lại. */
export async function revokeAllSessions(userId: number) {
  await db.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
}
