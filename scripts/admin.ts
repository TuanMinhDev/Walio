import "./load-env";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashPassword } from "../src/server/auth/password";
import { registerSchema } from "../src/server/auth/schema";
import { db } from "../src/server/db";

/**
 * Tạo admin, hoặc biến một tài khoản có sẵn thành admin và đặt mật khẩu mới.
 * Admin chỉ nằm trong DB, không ghi ở .env. Dùng: npm run admin
 */
const input = registerSchema.pick({ email: true, password: true });

async function ask() {
  let hidden = false;
  // Khi gõ mật khẩu thì không in ký tự ra màn hình.
  const output = new Writable({ write: (chunk, _enc, done) => (hidden ? done() : process.stdout.write(chunk, done)) });
  const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  // Đọc lần lượt từng dòng, không mất dòng khi dữ liệu được đưa vào qua pipe.
  const lines = rl[Symbol.asyncIterator]();
  const read = async (prompt: string) => {
    process.stdout.write(prompt);
    const line = await lines.next();
    return line.done ? "" : line.value;
  };
  const email = await read("Email admin: ");
  hidden = true;
  const password = await read("Mật khẩu (ít nhất 8 ký tự, không hiện khi gõ): ");
  hidden = false;
  process.stdout.write("\n");
  rl.close();
  return { email, password };
}

async function main() {
  const parsed = input.safeParse(await ask());
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  const { email, password } = parsed.data;
  const passwordHash = await hashPassword(password);
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    // Đổi mật khẩu thì tăng phiên bản token: các máy đang đăng nhập tài khoản này phải đăng nhập lại.
    await db.user.update({ where: { id: existing.id }, data: { role: "admin", passwordHash, tokenVersion: { increment: 1 } } });
    console.log(`Đã đặt ${email} làm admin và đổi mật khẩu.`);
  } else {
    await db.user.create({ data: { email, name: "Quản trị", role: "admin", passwordHash, wallets: { create: { name: "Tiền mặt", type: "cash" } } } });
    console.log(`Đã tạo admin ${email}.`);
  }
}

main()
  .catch((error) => {
    console.error(`✗ ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
