import { Prisma } from "@/generated/prisma/client";
import { db } from "../db";
import { AppError, badRequest, conflict } from "../http/errors";
import { hashPassword, verifyPassword } from "./password";
import { clearFailures, isLimited, recordFailure } from "./rate-limit";
import type { ChangePasswordInput, LoginInput, RegisterInput } from "./schema";
import type { TokenOwner } from "./token";

// Băm giả để email không tồn tại cũng tốn thời gian như email có thật.
const dummyHash = hashPassword("khong-dung-de-dang-nhap");

export async function login({ email, password }: LoginInput): Promise<TokenOwner> {
  if (isLimited(email)) throw new AppError(429, "Sai quá nhiều lần. Bạn thử lại sau 15 phút.");
  const user = await db.user.findUnique({ where: { email }, select: { id: true, tokenVersion: true, passwordHash: true } });
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
  if (!user || !valid) {
    recordFailure(email);
    throw new AppError(401, "Email hoặc mật khẩu không đúng");
  }
  clearFailures(email);
  return { id: user.id, tokenVersion: user.tokenVersion };
}

/** Tạo tài khoản kèm một ví tiền mặt để dùng được ngay. */
export async function register({ name, email, password }: RegisterInput): Promise<TokenOwner> {
  const passwordHash = await hashPassword(password);
  try {
    const user = await db.user.create({
      data: { name, email, passwordHash, wallets: { create: { name: "Tiền mặt", type: "cash" } } },
      select: { id: true, tokenVersion: true },
    });
    return user;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflict("Email này đã có tài khoản", "email");
    }
    throw error;
  }
}

/** Đổi mật khẩu và tăng phiên bản token: JWT trên mọi máy khác hết hiệu lực. */
export async function changePassword(userId: number, input: ChangePasswordInput): Promise<TokenOwner> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { passwordHash: true } });
  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
    throw badRequest("Mật khẩu hiện tại không đúng", "currentPassword");
  }
  return db.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(input.newPassword), tokenVersion: { increment: 1 } },
    select: { id: true, tokenVersion: true },
  });
}

export const updateProfile = (userId: number, name: string) => db.user.update({ where: { id: userId }, data: { name } });
