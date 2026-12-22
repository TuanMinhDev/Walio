import { Prisma } from "@/generated/prisma/client";
import { db } from "../db";
import { ledgerFor } from "../ledger/resolve";
import { claimPendingStore } from "../modules/accounts/pending";
import { AppError, badRequest, conflict } from "../http/errors";
import { hashPassword, verifyPassword } from "./password";
import { clearFailures, isLimited, recordFailure } from "./rate-limit";
import type { ChangePasswordInput, LoginInput, RegisterInput } from "./schema";
import type { TokenOwner } from "./token";

// Băm giả để email không tồn tại cũng tốn thời gian như email có thật.
const dummyHash = hashPassword("khong-dung-de-dang-nhap");

/** account có @ là email, không có là tên đăng nhập. */
export async function login({ account, password }: LoginInput): Promise<TokenOwner> {
  if (isLimited(account)) throw new AppError(429, "Sai quá nhiều lần. Bạn thử lại sau 15 phút.");
  const where = account.includes("@") ? { email: account } : { username: account };
  const user = await db.user.findUnique({ where, select: { id: true, tokenVersion: true, passwordHash: true } });
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
  if (!user || !valid) {
    recordFailure(account);
    throw new AppError(401, "Tài khoản hoặc mật khẩu không đúng");
  }
  clearFailures(account);
  return { id: user.id, tokenVersion: user.tokenVersion };
}

/**
 * Tạo tài khoản ở DB chính, rồi tạo một ví tiền mặt trong sổ của người đó để dùng được ngay.
 * Email hoặc tên đăng nhập đã được admin gán trước nơi lưu thì nhận luôn, ví đầu tiên nằm ở DB riêng.
 */
export async function register(input: RegisterInput): Promise<TokenOwner> {
  const passwordHash = await hashPassword(input.password);
  const login = input.by === "email" ? { email: input.email } : { username: input.username };
  let user;
  try {
    user = await db.user.create({
      data: { name: input.name, passwordHash, ...login },
      select: { id: true, tokenVersion: true, email: true, username: true, name: true, timezone: true, currency: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw input.by === "email" ? conflict("Email này đã có tài khoản", "email") : conflict("Tên đăng nhập này đã có người dùng", "username");
    }
    throw error;
  }
  try {
    await claimPendingStore(user);
  } catch (error) {
    // Chưa nhận được thì tài khoản dùng DB chung, dòng gán trước còn đó để admin gán lại ở màn Tài khoản.
    console.error("Chưa nhận được kho gán trước:", error);
  }
  try {
    const { client } = await ledgerFor(user);
    await client.wallet.create({ data: { userId: user.id, name: "Tiền mặt", type: "cash" } });
  } catch (error) {
    // Tài khoản đã tạo xong. Thiếu ví thì người dùng tự thêm sau, không chặn đăng ký.
    console.error("Chưa tạo được ví đầu tiên:", error);
  }
  return { id: user.id, tokenVersion: user.tokenVersion };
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
