import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { changePassword, login, register } from "@/server/auth/service";
import { removeCategory, updateCategory } from "@/server/modules/categories/service";
import { csvCell, exportCsv } from "@/server/modules/export/service";
import { saveBudgetMonth } from "@/server/modules/budgets/service";
import { getThemeSetting, saveTheme } from "@/server/modules/settings/service";
import { createTransaction, getTransaction, listTransactions, removeTransaction, updateTransaction } from "@/server/modules/transactions/service";
import { removeWallet, updateWallet } from "@/server/modules/wallets/service";
import { newLedger, newUser } from "./helpers";

describe("người này không đụng được dữ liệu người kia", () => {
  it("xem, sửa, xóa đều báo không tìm thấy", async () => {
    const [a, b] = await Promise.all([newLedger(), newLedger()]);
    const { id } = await a.spend(50_000, "2026-12-01");
    const input = { type: "expense" as const, amount: 1, date: "2026-12-01", note: "", walletId: b.bank, categoryId: b.food };
    await expect(getTransaction(b.user.id, id)).rejects.toThrow("Không tìm thấy");
    await expect(updateTransaction(b.user, id, input)).rejects.toThrow("Không tìm thấy");
    await expect(removeTransaction(b.user.id, id)).rejects.toThrow("Không tìm thấy");
    await expect(updateWallet(b.user.id, a.bank, { name: "x" })).rejects.toThrow("Không tìm thấy");
    await expect(removeWallet(b.user.id, a.cash)).rejects.toThrow("Không tìm thấy");
    await expect(updateCategory(b.user.id, a.food, { name: "x" })).rejects.toThrow("Không tìm thấy");
    await expect(removeCategory(b.user.id, a.food)).rejects.toThrow("Không tìm thấy");
    expect((await getTransaction(a.user.id, id)).amount).toBe(50_000);
  });

  it("không dùng được ví, danh mục của người khác", async () => {
    const [a, b] = await Promise.all([newLedger(), newLedger()]);
    const base = { type: "expense" as const, amount: 1000, date: "2026-12-01", note: "" };
    await expect(createTransaction(b.user, { ...base, walletId: a.bank, categoryId: b.food })).rejects.toThrow("Ví không tồn tại");
    await expect(createTransaction(b.user, { ...base, walletId: b.bank, categoryId: a.food })).rejects.toThrow("Danh mục không hợp lệ");
    await expect(b.move(1000, "2026-12-01", b.bank, a.cash)).rejects.toThrow("Ví không tồn tại");
    await expect(saveBudgetMonth(b.user.id, { month: "2026-12", total: null, items: [{ categoryId: a.food, limit: 1 }] })).rejects.toThrow();
  });
});

describe("danh sách giao dịch", () => {
  it("tìm, lọc và chia trang không sót, không lặp", async () => {
    const l = await newLedger();
    for (let i = 1; i <= 7; i++) await l.spend(i * 1000, `2026-12-0${(i % 3) + 1}`, l.food, l.bank, i === 4 ? "Đổ xăng" : `Khoản ${i}`);
    await l.move(9000, "2026-12-05");
    const seen: number[] = [];
    let cursor: number | undefined;
    do {
      const page = await listTransactions(l.user.id, { limit: 3, cursor });
      seen.push(...page.items.map((t) => t.id));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    expect([seen.length, new Set(seen).size]).toEqual([8, 8]);
    const find = async (q: string) => (await listTransactions(l.user.id, { limit: 50, q })).total;
    expect(await Promise.all([find("xăng"), find("4.000"), find("không có")])).toEqual([1, 1, 0]);
    expect((await listTransactions(l.user.id, { limit: 50, type: "transfer", walletId: l.cash })).total).toBe(1);
    const page = await listTransactions(l.user.id, { limit: 1, month: "2026-12", type: "expense" });
    expect(page.dayTotals["2026-12-03"].expense).toBe(7000);
  });
});

describe("tài khoản", () => {
  const email = `${randomUUID()}@test.local`;
  afterAll(() => db.user.deleteMany({ where: { email } }));
  it("đăng ký có sẵn một ví, đăng nhập đúng sai, không trùng email", async () => {
    const owner = await register({ by: "email", name: "An", email, password: "mat-khau-dai" });
    expect(owner.tokenVersion).toBe(0);
    expect(await db.wallet.count({ where: { userId: owner.id } })).toBe(1);
    expect(await login({ account: email, password: "mat-khau-dai" })).toEqual(owner);
    await expect(login({ account: email, password: "sai" })).rejects.toThrow("không đúng");
    await expect(register({ by: "email", name: "B", email, password: "mat-khau-dai" })).rejects.toThrow("đã có tài khoản");
  });

  it("đổi mật khẩu tăng phiên bản token để JWT cũ hết hiệu lực", async () => {
    const owner = await login({ account: email, password: "mat-khau-dai" });
    await expect(changePassword(owner.id, { currentPassword: "sai", newPassword: "mat-khau-moi-dai" })).rejects.toThrow("không đúng");
    const after = await changePassword(owner.id, { currentPassword: "mat-khau-dai", newPassword: "mat-khau-moi-dai" });
    expect(after).toEqual({ id: owner.id, tokenVersion: owner.tokenVersion + 1 });
    expect(await login({ account: email, password: "mat-khau-moi-dai" })).toEqual(after);
  });
});

it("màu giao diện lưu kèm người đổi", async () => {
  const admin = await newUser("admin");
  await saveTheme(admin.id, "peach");
  expect(await getThemeSetting()).toMatchObject({ theme: "peach", updatedBy: "Test" });
  await saveTheme(admin.id, "blue");
});

it("CSV chặn công thức và giữ dấu tiếng Việt", async () => {
  expect([csvCell("=1+1"), csvCell('a,"b"'), csvCell(-5)]).toEqual(["'=1+1", '"a,""b"""', "-5"]);
  const l = await newLedger();
  await l.spend(45_000, "2026-12-01", l.food, l.bank, "Phở sáng");
  expect(await exportCsv(l.user.id)).toContain("01/12/2026,Chi,45000,Ăn,Ngân hàng,,Phở sáng");
});
