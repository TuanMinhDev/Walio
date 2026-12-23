import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { Prisma } from "@/generated/prisma/client";
import type { CurrentUser, PasskeyDto } from "@/lib/types";
import { db } from "../db";
import { AppError, badRequest, conflict, notFound } from "../http/errors";
import type { TokenOwner } from "./token";

/**
 * Đăng nhập nhanh bằng Face ID, Touch ID, vân tay (passkey, chuẩn WebAuthn). Máy giữ khóa bí mật và chỉ mở khóa
 * khi nhận đúng mặt hoặc vân tay; máy chủ chỉ giữ khóa công khai để kiểm chữ ký.
 */
const RP_NAME = "Quản Lý Chi Tiêu";
const FAILED = "Không xác thực được bằng khuôn mặt, bạn thử lại hoặc đăng nhập bằng mật khẩu";

/** rpID: tên miền web đang chạy; khóa tạo trên tên miền nào chỉ dùng được ở tên miền đó. */
export type RelyingParty = { rpID: string; origin: string };
export const relyingParty = (url: URL): RelyingParty => ({ rpID: url.hostname, origin: url.origin });

const splitTransports = (text: string) => (text ? text.split(",") : undefined);

/** Đoán tên máy từ trình duyệt, để danh sách trong Cài đặt dễ nhận ra. iPad đời mới báo là Mac nên gộp chung. */
export function deviceNameOf(userAgent: string) {
  if (/iPhone/.test(userAgent)) return "iPhone";
  if (/iPad/.test(userAgent)) return "iPad";
  if (/Android/.test(userAgent)) return "Điện thoại Android";
  if (/Macintosh/.test(userAgent)) return "Mac hoặc iPad";
  if (/Windows/.test(userAgent)) return "Máy Windows";
  return "Thiết bị khác";
}

type Owner = Pick<CurrentUser, "id" | "name" | "phone" | "email" | "username">;

export async function registrationOptions(user: Owner, rp: RelyingParty) {
  const existing = await db.passkey.findMany({ where: { userId: user.id }, select: { id: true, transports: true } });
  return generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: rp.rpID,
    userName: user.phone ?? user.email ?? user.username ?? `tai-khoan-${user.id}`,
    userDisplayName: user.name,
    userID: new TextEncoder().encode(String(user.id)),
    attestationType: "none",
    // Máy đã bật rồi thì không tạo khóa thứ hai trên cùng máy.
    excludeCredentials: existing.map((k) => ({ id: k.id, transports: splitTransports(k.transports) })),
    authenticatorSelection: { residentKey: "required", userVerification: "required", authenticatorAttachment: "platform" },
  });
}

export async function saveRegistration(userId: number, response: RegistrationResponseJSON, challenge: string, rp: RelyingParty, userAgent: string) {
  let result;
  try {
    result = await verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: rp.origin, expectedRPID: rp.rpID, requireUserVerification: true });
  } catch {
    throw badRequest("Chưa bật được đăng nhập bằng khuôn mặt, bạn thử lại nhé");
  }
  if (!result.verified) throw badRequest("Chưa bật được đăng nhập bằng khuôn mặt, bạn thử lại nhé");
  const { credential } = result.registrationInfo;
  try {
    await db.passkey.create({
      data: {
        id: credential.id,
        userId,
        publicKey: credential.publicKey,
        counter: BigInt(credential.counter),
        transports: (credential.transports ?? []).join(","),
        deviceName: deviceNameOf(userAgent),
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw conflict("Máy này đã bật đăng nhập bằng khuôn mặt rồi");
    throw error;
  }
}

/** Không chỉ định khóa nào: máy tự đưa ra các khóa đã lưu cho trang này, người dùng nhìn vào máy là xong. */
export const loginOptions = (rp: RelyingParty) => generateAuthenticationOptions({ rpID: rp.rpID, userVerification: "required" });

export async function verifyLogin(response: AuthenticationResponseJSON, challenge: string, rp: RelyingParty): Promise<TokenOwner> {
  const key = await db.passkey.findUnique({ where: { id: response.id }, include: { user: { select: { id: true, tokenVersion: true } } } });
  if (!key) throw new AppError(401, "Khuôn mặt này chưa gắn với tài khoản nào. Bạn đăng nhập bằng mật khẩu rồi bật lại trong Cài đặt.");
  let result;
  try {
    result = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      credential: { id: key.id, publicKey: new Uint8Array(key.publicKey), counter: Number(key.counter), transports: splitTransports(key.transports) },
      requireUserVerification: true,
    });
  } catch {
    throw new AppError(401, FAILED);
  }
  if (!result.verified) throw new AppError(401, FAILED);
  await db.passkey.update({ where: { id: key.id }, data: { counter: BigInt(result.authenticationInfo.newCounter), lastUsedAt: new Date() } });
  return { id: key.user.id, tokenVersion: key.user.tokenVersion };
}

export async function listPasskeys(userId: number): Promise<PasskeyDto[]> {
  const rows = await db.passkey.findMany({ where: { userId }, select: { id: true, deviceName: true, createdAt: true, lastUsedAt: true }, orderBy: { createdAt: "asc" } });
  return rows.map((r) => ({ id: r.id, deviceName: r.deviceName, createdAt: r.createdAt.toISOString(), lastUsedAt: r.lastUsedAt?.toISOString() ?? null }));
}

export async function removePasskey(userId: number, id: string) {
  const { count } = await db.passkey.deleteMany({ where: { id, userId } });
  if (!count) throw notFound("máy đã bật");
}
