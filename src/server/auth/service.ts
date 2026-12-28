import { Prisma } from "@/generated/prisma/client";
import { toDbDate } from "@/lib/dates";
import { normalizePhone, PHONE_RE } from "@/lib/phone";
import { TRIAL_AI, TRIAL_DAYS, TRIAL_TIER } from "@/lib/plans";
import { db } from "../db";
import { ledgerFor } from "../ledger/resolve";
import { claimImageStore } from "../modules/accounts/image-stores";
import { claimPendingStore } from "../modules/accounts/pending";
import { claimPoolDb } from "../modules/accounts/pool";
import { AppError, badRequest, conflict, notFound } from "../http/errors";
import { hashPassword, verifyPassword } from "./password";
import { clearFailures, isLimited, recordFailure } from "./rate-limit";
import { parseAvatarImage, uploadedAvatar } from "./avatar";
import type { ChangePasswordInput, LoginInput, ProfileInput, RegisterInput } from "./schema";
import { revokeAllSessions } from "./sessions";
import type { TokenOwner } from "./token";

// Băm giả để email không tồn tại cũng tốn thời gian như email có thật.
const dummyHash = hashPassword("khong-dung-de-dang-nhap");

/** Câu điều kiện tìm tài khoản: có @ là email, giống số điện thoại thì tìm theo số (và tên đăng nhập cũ là số đó), còn lại là tên đăng nhập. */
function accountWhere(account: string): Prisma.UserWhereInput {
  if (account.includes("@")) return { email: account };
  const phone = normalizePhone(account);
  if (PHONE_RE.test(phone)) return { OR: [{ phone }, { username: account }, { username: phone }] };
  return { username: account };
}

export async function login({ account, password }: LoginInput): Promise<TokenOwner> {
  if (isLimited(account)) throw new AppError(429, "Sai quá nhiều lần. Bạn thử lại sau 15 phút.");
  const user = await db.user.findFirst({ where: accountWhere(account), select: { id: true, tokenVersion: true, passwordHash: true } });
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
  if (!user || !valid) {
    recordFailure(account);
    throw new AppError(401, "Tài khoản hoặc mật khẩu không đúng");
  }
  clearFailures(account);
  return { id: user.id, tokenVersion: user.tokenVersion };
}

/** Số điện thoại và email mỗi người một cái. Báo đúng ô bị trùng. except: tài khoản đang sửa hồ sơ của chính mình. */
async function assertFree(phone: string | null, email: string | null, except?: number) {
  const taken = await db.user.findFirst({
    where: { OR: [...(phone ? [{ phone }, { username: phone }] : []), ...(email ? [{ email }] : [])], ...(except ? { id: { not: except } } : {}) },
    select: { phone: true, username: true, email: true },
  });
  if (!taken) return;
  if (email && taken.email === email) throw conflict("Email này đã có tài khoản", "email");
  throw conflict("Số điện thoại này đã có tài khoản", "phone");
}

/**
 * Tạo tài khoản ở DB chính, rồi tạo một ví tiền mặt trong sổ của người đó để dùng được ngay.
 * Số điện thoại hoặc email đã được admin gán trước nơi lưu thì nhận luôn, ví đầu tiên nằm ở DB riêng.
 */
export async function register(input: RegisterInput): Promise<TokenOwner> {
  const passwordHash = await hashPassword(input.password);
  await assertFree(input.phone, input.email);
  const image = input.avatarImage ? parseAvatarImage(input.avatarImage) : null;
  let user;
  try {
    user = await db.user.create({
      data: {
        name: input.name,
        phone: input.phone,
        email: input.email,
        birthday: toDbDate(input.birthday),
        gender: input.gender,
        avatar: image ? uploadedAvatar() : input.avatar,
        passwordHash,
        // Người mới được dùng thử gói Pro vài ngày, hết hạn thì mua gói để ghi tiếp.
        planTier: TRIAL_TIER,
        planUntil: new Date(Date.now() + TRIAL_DAYS * 86_400_000),
        planTrial: true,
        planAiMonthly: TRIAL_AI,
        ...(image ? { avatarImage: { create: image } } : {}),
      },
      select: { id: true, tokenVersion: true, email: true, username: true, phone: true, name: true, timezone: true, currency: true },
    });
  } catch (error) {
    // Hai người bấm đăng ký cùng một số cùng lúc: kiểm ở trên đã qua nhưng DB vẫn chặn.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw conflict("Số điện thoại hoặc email này đã có tài khoản", "phone");
    throw error;
  }
  try {
    // Ưu tiên nơi admin gán trước theo email/sđt; không có thì lấy một DB trống và một kho ảnh trống làm nơi lưu riêng.
    const claimed = await claimPendingStore(user);
    if (!claimed) {
      // Hai kho độc lập: kho DB lỗi thì vẫn thử nhận kho ảnh.
      await claimPoolDb(user).catch((error) => console.error("Chưa nhận được DB riêng:", error));
      await claimImageStore(user);
    }
  } catch (error) {
    // Chưa nhận được thì tài khoản dùng DB chung, dòng gán trước / DB trong kho còn đó để admin xử lý sau.
    console.error("Chưa nhận được kho riêng:", error);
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

/** Đổi mật khẩu và tăng phiên bản token: đóng mọi phiên, máy đang dùng được mở phiên mới ngay sau đó. */
export async function changePassword(userId: number, input: ChangePasswordInput): Promise<TokenOwner> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { passwordHash: true } });
  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
    throw badRequest("Mật khẩu hiện tại không đúng", "currentPassword");
  }
  const owner = await db.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(input.newPassword), tokenVersion: { increment: 1 } },
    select: { id: true, tokenVersion: true },
  });
  await revokeAllSessions(userId);
  return owner;
}

/** Admin đặt lại mật khẩu khi người dùng quên. Mọi thiết bị của người đó phải đăng nhập lại bằng mật khẩu mới. */
export async function resetPassword(userId: number, password: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user || user.role === "admin") throw notFound("tài khoản");
  await db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password), tokenVersion: { increment: 1 } } });
  await revokeAllSessions(userId);
}

/** Sửa hồ sơ. Không để tài khoản mất hết cách đăng nhập: phải còn số điện thoại, email hoặc tên đăng nhập. */
export async function updateProfile(userId: number, input: ProfileInput) {
  const current = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { username: true } });
  if (!input.phone && !input.email && !current.username) throw badRequest("Cần giữ số điện thoại hoặc email để đăng nhập", "phone");
  await assertFree(input.phone, input.email, userId);
  await db.user.update({
    where: { id: userId },
    data: { name: input.name, phone: input.phone, email: input.email, birthday: input.birthday ? toDbDate(input.birthday) : null, gender: input.gender },
  });
}
