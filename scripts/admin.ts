import "./load-env";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashPassword } from "../src/server/auth/password";
import { z } from "zod";
import { emailSchema, usernameSchema } from "../src/server/auth/schema";
import { db } from "../src/server/db";

/**
 * Tạo admin, hoặc biến một tài khoản có sẵn thành admin và đặt mật khẩu mới.
 * Nhận email hoặc tên đăng nhập (có @ là email). Admin chỉ nằm trong DB, không ghi ở .env. Dùng: npm run admin
 */
const input = z.object({
  account: z.string().trim().min(1, "Nhập email hoặc tên đăng nhập"),
  password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự").max(200, "Mật khẩu quá dài"),
});
/** Có @ thì kiểm như email, không thì như tên đăng nhập, giống ô đăng nhập của app. */
function accountOf(account: string): { email?: string; username?: string } {
  const isEmail = account.includes("@");
  const checked = (isEmail ? emailSchema : usernameSchema).safeParse(account);
  if (!checked.success) throw new Error(checked.error.issues[0].message);
  return isEmail ? { email: checked.data } : { username: checked.data };
}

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
  const account = await read("Email hoặc tên đăng nhập của admin: ");
  hidden = true;
  const password = await read("Mật khẩu (ít nhất 8 ký tự, không hiện khi gõ): ");
  hidden = false;
  process.stdout.write("\n");
  rl.close();
  return { account, password };
}

async function main() {
  const parsed = input.safeParse(await ask());
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  const who = accountOf(parsed.data.account);
  const label = who.email ?? who.username;
  const passwordHash = await hashPassword(parsed.data.password);
  const existing = await db.user.findUnique({ where: who.email ? { email: who.email } : { username: who.username }, select: { id: true } });
  if (existing) {
    // Đổi mật khẩu thì tăng phiên bản token: các máy đang đăng nhập tài khoản này phải đăng nhập lại.
    await db.user.update({ where: { id: existing.id }, data: { role: "admin", passwordHash, tokenVersion: { increment: 1 } } });
    console.log(`Đã đặt ${label} làm admin và đổi mật khẩu.`);
  } else {
    // Admin chỉ quản lý hệ thống, không có sổ thu chi nên không tạo ví.
    await db.user.create({ data: { ...who, name: "Quản trị", role: "admin", passwordHash } });
    console.log(`Đã tạo admin ${label}.`);
  }
}

main()
  .catch((error) => {
    console.error(`✗ ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
