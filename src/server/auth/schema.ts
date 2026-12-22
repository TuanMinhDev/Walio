import { z } from "zod";

export const emailSchema = z.string("Nhập email").trim().toLowerCase().max(191).pipe(z.email("Email chưa đúng"));
/** Cho người không có email. Không có @ nên ô đăng nhập phân biệt được với email. */
export const usernameSchema = z
  .string("Nhập tên đăng nhập")
  .trim()
  .toLowerCase()
  .min(3, "Tên đăng nhập cần ít nhất 3 ký tự")
  .max(40, "Tên đăng nhập tối đa 40 ký tự")
  .regex(/^[a-z0-9._]+$/, "Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm và gạch dưới");
const newPassword = z.string("Nhập mật khẩu").min(8, "Mật khẩu cần ít nhất 8 ký tự").max(200, "Mật khẩu quá dài");
const name = z.string("Nhập tên").trim().min(1, "Nhập tên").max(100);

/** account là email hoặc tên đăng nhập. */
export const loginSchema = z.object({
  account: z.string("Nhập email hoặc tên đăng nhập").trim().toLowerCase().min(1, "Nhập email hoặc tên đăng nhập").max(191),
  password: z.string("Nhập mật khẩu").min(1, "Nhập mật khẩu").max(200),
});
/** Đăng ký bằng email, hoặc bằng tên đăng nhập cho người không có email. */
export const registerSchema = z.discriminatedUnion("by", [
  z.object({ by: z.literal("email"), name, email: emailSchema, password: newPassword }),
  z.object({ by: z.literal("username"), name, username: usernameSchema, password: newPassword }),
]);
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1, "Nhập mật khẩu hiện tại").max(200), newPassword });
export const profileSchema = z.object({ name });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
