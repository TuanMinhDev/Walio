import { hashPassword } from "../../src/server/auth/password";
import { db } from "../../src/server/db";

type Account = { email?: string; password?: string; name: string };

/** Tạo tài khoản thường nếu chưa có. Admin không tạo ở đây mà bằng npm run admin. */
export async function seedAccount({ email, password, name }: Account) {
  if (!email || !password) {
    console.log(`Bỏ qua tài khoản ${name}: chưa đặt email hoặc mật khẩu trong .env`);
    return null;
  }
  const key = email.trim().toLowerCase();
  const existing = await db.user.findUnique({ where: { email: key }, select: { id: true } });
  if (existing) return { id: existing.id, isNew: false };

  // Tài khoản mẫu có bộ ví riêng trong demo.ts.
  const user = await db.user.create({ data: { email: key, name, role: "user", passwordHash: await hashPassword(password) } });
  console.log(`Đã tạo tài khoản ${key}`);
  return { id: user.id, isNew: true };
}
