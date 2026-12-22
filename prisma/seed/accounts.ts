import { hashPassword } from "../../src/server/auth/password";
import { db } from "../../src/server/db";
import type { Role } from "../../src/lib/types";

type Account = { email?: string; password?: string; name: string; role: Role };

export async function seedAccount({ email, password, name, role }: Account) {
  if (!email || !password) {
    console.log(`Bỏ qua tài khoản ${name}: chưa đặt email hoặc mật khẩu trong .env`);
    return null;
  }
  const key = email.trim().toLowerCase();
  const existing = await db.user.findUnique({ where: { email: key }, select: { id: true } });
  if (existing) return { id: existing.id, isNew: false };

  const user = await db.user.create({
    data: {
      email: key, name, role, passwordHash: await hashPassword(password),
      // Tài khoản mẫu có bộ ví riêng trong demo.ts.
      ...(role === "admin" ? { wallets: { create: { name: "Tiền mặt", type: "cash" as const } } } : {}),
    },
  });
  console.log(`Đã tạo tài khoản ${key}`);
  return { id: user.id, isNew: true };
}
