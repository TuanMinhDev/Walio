import { randomUUID } from "node:crypto";
import { newUser } from "./helpers";
import { createConnection } from "mariadb";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { parseDbUrl } from "@/server/db-config";
import { clientFor, dropClient } from "@/server/ledger/clients";
import { withLedger } from "@/server/ledger/context";
import { ledgerFor } from "@/server/ledger/resolve";
import { register } from "@/server/auth/service";
import { createStore, listStores, removeStore } from "@/server/modules/stores/service";
import { createTransaction, listTransactions } from "@/server/modules/transactions/service";
import { createCategory } from "@/server/modules/categories/service";
import { getBudgetMonth, saveBudgetMonth } from "@/server/modules/budgets/service";
import { walletRepo } from "@/server/modules/wallets/repo";


/** Kho riêng thử nghiệm: một database nữa trên cùng máy chủ test, xóa khi xong. */
const storeUrl = (() => {
  const url = new URL(process.env.DATABASE_URL!);
  url.pathname = `${url.pathname}_kho`;
  return url.toString();
})();
const SLOW = 180_000;
const created: string[] = [];

afterAll(async () => {
  await dropClient(storeUrl);
  await db.userStore.deleteMany({ where: { email: { in: created } } });
  // Giao dịch chặn xóa danh mục và ví, nên xóa trước rồi mới xóa tài khoản.
  await db.transaction.deleteMany({ where: { user: { email: { in: created } } } });
  await db.user.deleteMany({ where: { email: { in: created } } });
  const { database, ...server } = parseDbUrl(storeUrl);
  const conn = await createConnection({ ...server, allowPublicKeyRetrieval: true });
  await conn.query(`DROP DATABASE IF EXISTS \`${database}\``);
  await conn.end();
}, SLOW);

describe("kho riêng theo email", () => {
  let adminId = 0;
  it("không nhận DB chung làm kho riêng", async () => {
    adminId = (await newUser("admin")).id;
    await expect(createStore(adminId, { email: "a@test.local", dbUrl: process.env.DATABASE_URL!, note: "" })).rejects.toThrow("DB chung");
    await expect(createStore(adminId, { email: "a@test.local", dbUrl: "postgres://x", note: "" })).rejects.toThrow("mysql://");
  });

  it("gán kho thì sổ chuyển sang, ghi mới vào kho; gỡ kho thì sổ về DB chung", async () => {
    const email = `${randomUUID()}@test.local`;
    created.push(email);
    const owner = await register({ by: "email", name: "Kho", email, password: "mat-khau-dai" });
    const user = { ...owner, email, name: "Kho", timezone: "Asia/Ho_Chi_Minh", currency: "VND" };
    const main = await ledgerFor(user);
    expect(main.storeId).toBeNull();
    const [wallet] = await walletRepo.list(owner.id);
    const food = (await db.category.findFirst({ where: { userId: null, type: "expense" } }))!.id;
    const input = { type: "expense" as const, amount: 50_000, date: "2026-12-01", note: "Trước khi gán", walletId: wallet.id, categoryId: food };
    await createTransaction(user, input);
    const own = (await createCategory(owner.id, { name: "Riêng của tôi", type: "expense", icon: "gift" })).id;
    await createTransaction(user, { ...input, categoryId: own, note: "Danh mục riêng" });
    await saveBudgetMonth(owner.id, { month: "2026-12", total: null, items: [{ categoryId: own, limit: 100_000 }] });

    const { moved } = await createStore(adminId, { email, dbUrl: storeUrl, note: "" });
    expect(moved).toMatchObject({ wallets: 1, categories: 1, transactions: 2, budgets: 1 });
    expect(await db.transaction.count({ where: { userId: owner.id } })).toBe(0);
    expect((await listStores()).find((s) => s.email === email)?.accountName).toBe("Kho");

    const store = await ledgerFor(user);
    expect(store.storeId).not.toBeNull();
    await withLedger(store, async () => {
      // Sang kho mới, ví được cấp id mới.
      const [movedWallet] = await walletRepo.list(owner.id);
      expect(movedWallet.name).toBe(wallet.name);
      await createTransaction(user, { ...input, walletId: movedWallet.id, note: "Sau khi gán" });
      const page = await listTransactions(owner.id, { limit: 40 });
      expect(page.items.map((t) => t.note).sort()).toEqual(["Danh mục riêng", "Sau khi gán", "Trước khi gán"]);
      expect(page.items.find((t) => t.note === "Danh mục riêng")?.category?.name).toBe("Riêng của tôi");
    });
    expect(await clientFor(storeUrl).transaction.count({ where: { userId: owner.id } })).toBe(3);

    const back = await removeStore(store.storeId!, false);
    expect(back).toMatchObject({ wallets: 1, categories: 1, transactions: 3, budgets: 1 });
    expect(await db.transaction.count({ where: { userId: owner.id } })).toBe(3);
    // Ngân sách và giao dịch vẫn trỏ đúng danh mục riêng sau hai lần chuyển.
    const budget = await getBudgetMonth(owner.id, "2026-12", "2026-12-22");
    expect(budget.items.find((i) => i.name === "Riêng của tôi")).toMatchObject({ limit: 100_000, spent: 50_000 });
    expect((await ledgerFor(user)).storeId).toBeNull();
  }, SLOW);

  it("gán trước khi đăng ký: ví đầu tiên tạo luôn trong kho", async () => {
    const email = `${randomUUID()}@test.local`;
    created.push(email);
    const { moved } = await createStore(adminId, { email, dbUrl: storeUrl, note: "" });
    expect(moved).toBeNull();
    const owner = await register({ by: "email", name: "Mới", email, password: "mat-khau-dai" });
    expect(await db.wallet.count({ where: { userId: owner.id } })).toBe(0);
    expect(await clientFor(storeUrl).wallet.count({ where: { userId: owner.id } })).toBe(1);
  }, SLOW);

  it("người không có email đăng ký bằng tên đăng nhập, sổ ở DB chung", async () => {
    const username = `kho_${randomUUID().slice(0, 8)}`;
    const owner = await register({ by: "username", name: "Không email", username, password: "mat-khau-dai" });
    expect(await db.wallet.count({ where: { userId: owner.id } })).toBe(1);
    await expect(register({ by: "username", name: "Trùng", username, password: "mat-khau-dai" })).rejects.toThrow("đã có người dùng");
    await db.user.delete({ where: { id: owner.id } });
  });
});
