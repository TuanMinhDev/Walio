import { expect, it } from "vitest";
import { listWallets, removeWallet, updateWallet } from "@/server/modules/wallets/service";
import { createTransaction, removeTransaction, updateTransaction } from "@/server/modules/transactions/service";
import { getOverview } from "@/server/modules/reports/service";
import { newLedger } from "./helpers";

const balances = async (userId: number) => Object.fromEntries((await listWallets(userId)).map((w) => [w.name, w.balance]));

it("số dư khớp với sổ giao dịch", async () => {
  const l = await newLedger();
  await l.earn(500_000, "2026-12-01");
  await l.spend(120_000, "2026-12-02");
  await l.move(300_000, "2026-12-03");
  expect(await balances(l.user.id)).toEqual({ "Ngân hàng": 1_080_000, "Tiền mặt": 500_000 });
});

it("chuyển ví không đổi tổng dư, tổng thu, tổng chi", async () => {
  const l = await newLedger();
  await l.earn(500_000, "2026-12-01");
  await l.spend(100_000, "2026-12-01");
  const before = await getOverview(l.user.id, "2026-12", "2026-12-21");
  await l.move(700_000, "2026-12-02");
  const after = await getOverview(l.user.id, "2026-12", "2026-12-21");
  expect([after.totalBalance, after.income, after.expense]).toEqual([before.totalBalance, before.income, before.expense]);
  expect(after.totalBalance).toBe(1_600_000);
});

it("sửa rồi xóa giao dịch thì số dư tính lại", async () => {
  const l = await newLedger();
  const { id } = await l.spend(100_000, "2026-12-02");
  await updateTransaction(l.user, id, { type: "transfer", amount: 50_000, date: "2026-12-02", note: "", walletId: l.bank, toWalletId: l.cash });
  expect(await balances(l.user.id)).toEqual({ "Ngân hàng": 950_000, "Tiền mặt": 250_000 });
  await removeTransaction(l.user.id, id);
  expect(await balances(l.user.id)).toEqual({ "Ngân hàng": 1_000_000, "Tiền mặt": 200_000 });
});

it("ví có giao dịch không xóa được, cất đi vẫn tính vào tổng", async () => {
  const l = await newLedger();
  await l.move(100_000, "2026-12-02");
  await expect(removeWallet(l.user.id, l.cash)).rejects.toThrow("không xóa được");
  await updateWallet(l.user.id, l.cash, { isArchived: true });
  const overview = await getOverview(l.user.id, "2026-12", "2026-12-21");
  expect(overview.wallets.map((w) => w.name)).toEqual(["Ngân hàng"]);
  expect(overview.totalBalance).toBe(1_200_000);
  await expect(l.move(1000, "2026-12-03")).rejects.toThrow("đã cất");
});

it("chặn ngày tương lai và danh mục sai loại", async () => {
  const l = await newLedger();
  await expect(l.spend(1000, "2999-01-01")).rejects.toThrow("sau hôm nay");
  const wrong = { type: "expense" as const, amount: 1000, date: "2026-12-01", note: "", walletId: l.bank, categoryId: l.salary };
  await expect(createTransaction(l.user, wrong)).rejects.toThrow("Danh mục không hợp lệ");
});
