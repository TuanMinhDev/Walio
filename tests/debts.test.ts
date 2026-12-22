import { expect, it } from "vitest";
import { addDebtPayment, createDebt, listDebts, removeDebt, removeDebtPayment, updateDebt } from "@/server/modules/debts/service";
import { getOverview } from "@/server/modules/reports/service";
import { listWallets, removeWallet } from "@/server/modules/wallets/service";
import { newLedger } from "./helpers";
import { db } from "@/server/db";

const balances = async (userId: number) => Object.fromEntries((await listWallets(userId)).map((w) => [w.name, w.balance]));
const debt = (over: object = {}) => ({ direction: "lent" as const, person: "Hải", amount: 2_000_000, startDate: "2026-12-01", dueDate: null, walletId: null, note: "", ...over });
const pay = (amount: number, over: object = {}) => ({ amount, date: "2026-12-10", walletId: null, note: "", ...over });

it("tính đã trả, còn lại và tổng hai chiều", async () => {
  const { user } = await newLedger();
  const lent = await createDebt(user, debt());
  await createDebt(user, debt({ direction: "borrowed", person: "Cửa hàng", amount: 9_600_000 }));
  await addDebtPayment(user, lent.id, pay(500_000));
  const list = await listDebts(user);
  expect([list.lent, list.borrowed]).toEqual([1_500_000, 9_600_000]);
  expect(list.items.find((d) => d.id === lent.id)).toMatchObject({ paid: 500_000, remaining: 1_500_000, isSettled: false });
  await addDebtPayment(user, lent.id, pay(1_500_000));
  const after = await listDebts(user);
  expect(after.lent).toBe(0);
  // Trả xong thì nằm cuối danh sách.
  expect(after.items.at(-1)).toMatchObject({ id: lent.id, isSettled: true, remaining: 0 });
});

it("gắn ví thì số dư đổi theo, không gắn thì giữ nguyên, thu chi không đổi", async () => {
  const l = await newLedger();
  const before = await getOverview(l.user.id, "2026-12", "2026-12-21");
  const lent = await createDebt(l.user, debt({ walletId: l.cash, amount: 150_000 }));
  const owed = await createDebt(l.user, debt({ direction: "borrowed", walletId: l.bank, amount: 400_000 }));
  await createDebt(l.user, debt({ amount: 999_000 }));
  expect(await balances(l.user.id)).toEqual({ "Ngân hàng": 1_400_000, "Tiền mặt": 50_000 });
  await addDebtPayment(l.user, lent.id, pay(100_000, { walletId: l.bank }));
  await addDebtPayment(l.user, owed.id, pay(250_000, { walletId: l.cash }));
  await addDebtPayment(l.user, owed.id, pay(50_000));
  expect(await balances(l.user.id)).toEqual({ "Ngân hàng": 1_500_000, "Tiền mặt": -200_000 });
  const after = await getOverview(l.user.id, "2026-12", "2026-12-21");
  expect([after.income, after.expense]).toEqual([before.income, before.expense]);
  expect(after.totalBalance).toBe(1_300_000);
});

it("xóa lần trả và xóa khoản nợ thì số dư tính lại", async () => {
  const l = await newLedger();
  const { id } = await createDebt(l.user, debt({ walletId: l.cash, amount: 150_000 }));
  const payment = await addDebtPayment(l.user, id, pay(100_000, { walletId: l.cash }));
  expect((await balances(l.user.id))["Tiền mặt"]).toBe(150_000);
  await removeDebtPayment(l.user.id, id, payment.id);
  expect((await balances(l.user.id))["Tiền mặt"]).toBe(50_000);
  await addDebtPayment(l.user, id, pay(100_000, { walletId: l.bank }));
  await removeDebt(l.user.id, id);
  expect(await balances(l.user.id)).toEqual({ "Ngân hàng": 1_000_000, "Tiền mặt": 200_000 });
  expect(await db.debtPayment.count({ where: { userId: l.user.id } })).toBe(0);
});

it("chặn trả quá số nợ, ngày sai và sửa số tiền thấp hơn phần đã trả", async () => {
  const { user } = await newLedger();
  const { id } = await createDebt(user, debt({ amount: 300_000 }));
  await addDebtPayment(user, id, pay(200_000));
  await expect(addDebtPayment(user, id, pay(100_001))).rejects.toThrow("lớn hơn số còn nợ");
  await expect(addDebtPayment(user, id, pay(1000, { date: "2026-11-30" }))).rejects.toThrow("từ ngày vay");
  await expect(addDebtPayment(user, id, pay(1000, { date: "2999-01-01" }))).rejects.toThrow("sau hôm nay");
  await expect(createDebt(user, debt({ startDate: "2999-01-01" }))).rejects.toThrow("sau hôm nay");
  await expect(updateDebt(user, id, { ...debt(), amount: 199_999 })).rejects.toThrow("phần đã trả");
  await expect(updateDebt(user, id, { ...debt(), startDate: "2026-12-11" })).rejects.toThrow("trước các lần trả");
  await updateDebt(user, id, { ...debt(), person: "Hải Nam", amount: 200_000, dueDate: "2027-01-15" });
  expect((await listDebts(user)).items[0]).toMatchObject({ person: "Hải Nam", isSettled: true, dueDate: "2027-01-15" });
});

it("hai lần trả gửi cùng lúc không vượt số nợ", async () => {
  const { user } = await newLedger();
  const { id } = await createDebt(user, debt({ amount: 100_000 }));
  const results = await Promise.allSettled([addDebtPayment(user, id, pay(80_000)), addDebtPayment(user, id, pay(80_000))]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect((await listDebts(user)).items[0].paid).toBe(80_000);
});

it("quá hạn lên đầu, khoản không hẹn ngày đứng sau", async () => {
  const { user } = await newLedger();
  await createDebt(user, debt({ person: "Không hẹn" }));
  await createDebt(user, debt({ person: "Còn hạn", dueDate: "2999-01-01" }));
  await createDebt(user, debt({ person: "Quá hạn", dueDate: "2026-12-02" }));
  const { items } = await listDebts(user);
  expect(items.map((d) => d.person)).toEqual(["Quá hạn", "Còn hạn", "Không hẹn"]);
  expect(items.map((d) => d.isOverdue)).toEqual([true, false, false]);
});

it("không đụng được khoản nợ và ví của người khác, ví đã cất không chọn được", async () => {
  const mine = await newLedger();
  const other = await newLedger();
  const { id } = await createDebt(mine.user, debt());
  await expect(addDebtPayment(other.user, id, pay(1000))).rejects.toThrow("Không tìm thấy");
  await expect(updateDebt(other.user, id, debt())).rejects.toThrow("Không tìm thấy");
  await expect(removeDebt(other.user.id, id)).rejects.toThrow("Không tìm thấy");
  await expect(createDebt(other.user, debt({ walletId: mine.cash }))).rejects.toThrow("Ví không tồn tại");
  await expect(addDebtPayment(mine.user, id, pay(1000, { walletId: other.cash }))).rejects.toThrow("Ví không tồn tại");
  expect((await listDebts(other.user)).items).toEqual([]);
});

it("ví đang gắn khoản nợ không xóa được", async () => {
  const l = await newLedger();
  const { id } = await createDebt(l.user, debt({ walletId: l.cash, amount: 1000 }));
  await expect(removeWallet(l.user.id, l.cash)).rejects.toThrow("gắn với khoản nợ");
  await removeDebt(l.user.id, id);
  await removeWallet(l.user.id, l.cash);
});
