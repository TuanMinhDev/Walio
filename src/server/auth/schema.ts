import { z } from "zod";

const email = z.string("Nhập email").trim().toLowerCase().max(191).pipe(z.email("Email chưa đúng"));
const newPassword = z.string("Nhập mật khẩu").min(8, "Mật khẩu cần ít nhất 8 ký tự").max(200, "Mật khẩu quá dài");

export const loginSchema = z.object({ email, password: z.string("Nhập mật khẩu").min(1, "Nhập mật khẩu").max(200) });
export const registerSchema = z.object({
  name: z.string("Nhập tên").trim().min(1, "Nhập tên").max(100),
  email,
  password: newPassword,
});
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1, "Nhập mật khẩu hiện tại").max(200), newPassword });
export const profileSchema = z.object({ name: z.string().trim().min(1, "Nhập tên").max(100) });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
