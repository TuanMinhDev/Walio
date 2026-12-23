import { randomUUID } from "node:crypto";
import { afterAll } from "vitest";
import { registerSchema } from "@/server/auth/schema";
import { db } from "@/server/db";
import { createCategory } from "@/server/modules/categories/service";
import { createTransaction } from "@/server/modules/transactions/service";
import { createWallet } from "@/server/modules/wallets/service";

export const TZ = "Asia/Ho_Chi_Minh";

/** Số điện thoại ngẫu nhiên để các lần chạy không trùng nhau. */
export const randomPhone = () => `09${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
/** Dữ liệu đăng ký đủ ô như form, đi qua đúng bước kiểm tra của API. */
export const signUp = (fields: Record<string, string> = {}) =>
  registerSchema.parse({ name: "Test", phone: randomPhone(), birthday: "1995-05-20", gender: "male", password: "mat-khau-dai", confirmPassword: "mat-khau-dai", ...fields });
const created: number[] = [];

/** Mỗi test một người dùng riêng nên các file chạy song song không ảnh hưởng nhau. */
export async function newUser(role: "user" | "admin" = "user") {
  const user = await db.user.create({ data: { email: `${randomUUID()}@test.local`, name: "Test", passwordHash: "x", role } });
  created.push(user.id);
  return { id: user.id, timezone: TZ };
}

export async function newLedger() {
  const user = await newUser();
  const bank = (await createWallet(user.id, { name: "Ngân hàng", type: "bank", openingBalance: 1_000_000 })).id;
  const cash = (await createWallet(user.id, { name: "Tiền mặt", type: "cash", openingBalance: 200_000 })).id;
  const food = (await createCategory(user.id, { name: "Ăn", type: "expense", icon: "utensils" })).id;
  const shop = (await createCategory(user.id, { name: "Mua", type: "expense", icon: "tag" })).id;
  const salary = (await createCategory(user.id, { name: "Lương chính", type: "income", icon: "briefcase" })).id;
  const spend = (amount: number, date: string, categoryId = food, walletId = bank, note = "") =>
    createTransaction(user, { type: "expense", amount, date, note, walletId, categoryId });
  const earn = (amount: number, date: string, walletId = bank) =>
    createTransaction(user, { type: "income", amount, date, note: "", walletId, categoryId: salary });
  const move = (amount: number, date: string, walletId = bank, toWalletId = cash) =>
    createTransaction(user, { type: "transfer", amount, date, note: "", walletId, toWalletId });
  return { user, bank, cash, food, shop, salary, spend, earn, move };
}

afterAll(async () => {
  await db.transaction.deleteMany({ where: { userId: { in: created } } });
  await db.user.deleteMany({ where: { id: { in: created } } });
  await db.$disconnect();
});
