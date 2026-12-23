import { z } from "zod";
import { isRealDate } from "@/lib/dates";
import { normalizePhone, PHONE_RE } from "@/lib/phone";
import { AVATARS } from "@/lib/profile";

export const emailSchema = z.string("Nhập email").trim().toLowerCase().max(191).pipe(z.email("Email chưa đúng"));
/** Tài khoản cũ không có email (vd admin). Đăng ký mới dùng số điện thoại. */
export const usernameSchema = z
  .string("Nhập tên đăng nhập")
  .trim()
  .toLowerCase()
  .min(3, "Tên đăng nhập cần ít nhất 3 ký tự")
  .max(40, "Tên đăng nhập tối đa 40 ký tự")
  .regex(/^[a-z0-9._]+$/, "Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm và gạch dưới");
export const phoneSchema = z.string("Nhập số điện thoại").transform(normalizePhone).pipe(z.string().regex(PHONE_RE, "Số điện thoại cần 10 số, bắt đầu bằng 0"));
export const newPassword = z.string("Nhập mật khẩu").min(8, "Mật khẩu cần ít nhất 8 ký tự").max(200, "Mật khẩu quá dài");
const name = z.string("Nhập tên").trim().min(1, "Nhập tên").max(100);
/** Ô để trống thì coi như không điền. */
const blankAsNull = (value: unknown) => (typeof value === "string" && !value.trim() ? null : value);
const optionalEmail = z.preprocess(blankAsNull, emailSchema.nullable().default(null));
const optionalPhone = z.preprocess(blankAsNull, phoneSchema.nullable().default(null));
const birthday = z
  .string("Chọn ngày sinh")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Chọn ngày sinh")
  .refine(isRealDate, "Ngày sinh chưa đúng")
  .refine((d) => d >= "1900-01-01" && d <= new Date().toISOString().slice(0, 10), "Ngày sinh chưa đúng");
const gender = z.enum(["male", "female"], "Chọn giới tính");
/** Ảnh tự tải lên: data URL JPEG, PNG hoặc WebP đã thu nhỏ trên trình duyệt. */
export const avatarImageSchema = z.string().max(400_000, "Ảnh quá lớn").regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Ảnh chưa đúng định dạng");
const avatarPreset = z.enum(AVATARS);
/** Mật khẩu mới và ô nhập lại phải khớp. */
const confirmed = <T extends { password: string; confirmPassword: string }>(data: T) => data.password === data.confirmPassword;
const MISMATCH = { message: "Mật khẩu nhập lại chưa khớp", path: ["confirmPassword"] };

/** account là số điện thoại, email, hoặc tên đăng nhập của tài khoản cũ. */
export const loginSchema = z.object({
  account: z.string("Nhập số điện thoại hoặc email").trim().toLowerCase().min(1, "Nhập số điện thoại hoặc email").max(191),
  password: z.string("Nhập mật khẩu").min(1, "Nhập mật khẩu").max(200),
});
/** Đăng ký bằng số điện thoại. Email không bắt buộc. Ảnh đại diện: chọn trong bộ có sẵn, tự tải lên, hoặc để app tự chọn. */
export const registerSchema = z
  .object({
    name,
    phone: phoneSchema,
    email: optionalEmail,
    birthday,
    gender,
    password: newPassword,
    confirmPassword: z.string("Nhập lại mật khẩu"),
    avatar: z.preprocess(blankAsNull, avatarPreset.nullable().default(null)),
    avatarImage: z.preprocess(blankAsNull, avatarImageSchema.nullable().default(null)),
  })
  .refine(confirmed, MISMATCH);
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1, "Nhập mật khẩu hiện tại").max(200), newPassword });
/** Admin đặt lại mật khẩu cho người dùng, không cần mật khẩu cũ. */
export const resetPasswordSchema = z.object({ password: newPassword, confirmPassword: z.string("Nhập lại mật khẩu") }).refine(confirmed, MISMATCH);
/** Hồ sơ ở màn Cài đặt. Tài khoản cũ có thể chưa có số điện thoại, ngày sinh, giới tính. */
export const profileSchema = z.object({
  name,
  phone: optionalPhone,
  email: optionalEmail,
  birthday: z.preprocess(blankAsNull, birthday.nullable().default(null)),
  gender: z.preprocess(blankAsNull, gender.nullable().default(null)),
});
/** Đổi ảnh đại diện: một hình có sẵn, ảnh tự tải lên, hoặc "auto" để app tự chọn theo tuổi và giới tính. */
export const avatarSchema = z.union([z.object({ preset: z.union([avatarPreset, z.literal("auto")]) }), z.object({ image: avatarImageSchema })]);

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type AvatarInput = z.infer<typeof avatarSchema>;
