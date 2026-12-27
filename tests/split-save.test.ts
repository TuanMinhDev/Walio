import { expect, it } from "vitest";
import { db } from "@/server/db";
import { listDebts } from "@/server/modules/debts/service";
import { saveSmartSchema } from "@/server/modules/smart-entry/schema";
import { saveSmart } from "@/server/modules/smart-entry/service";
import { listWallets } from "@/server/modules/wallets/service";
import { newLedger } from "./helpers";

const balances = async (userId: number) => Object.fromEntries((await listWallets(userId)).map((w) => [w.name, w.balance]));
const people = [
  { person: "Nam", amount: 125_000, note: "Bách hóa 24/12: Thịt, Rau" },
  { person: "Chị Lan", amount: 52_500, note: "Bách hóa 24/12: Rau, Bia" },
];

it("chia tiền: phần của bạn là khoản chi, phần người khác là khoản cho vay, ví trừ đủ cả hóa đơn", async () => {
  const { user, bank, food } = await newLedger();
  const input = saveSmartSchema.parse({
    source: "ocr",
    transactions: [{ type: "expense", amount: 52_500, date: "2026-12-24", note: "Bách hóa (phần của bạn)", walletId: bank, categoryId: food }],
    split: { walletId: bank, date: "2026-12-24", dueDate: "2026-12-31", people },
  });
  const saved = await saveSmart(user, input, null);
  expect(saved.count).toBe(1);
  expect(saved.debtIds).toHaveLength(2);
  expect((await balances(user.id))["Ngân hàng"]).toBe(1_000_000 - 230_000);
  const debts = await listDebts(user);
  expect(debts.lent).toBe(177_500);
  expect(debts.items.map((d) => [d.person, d.direction, d.amount, d.startDate, d.dueDate, d.wallet?.id, d.note])).toEqual(
    expect.arrayContaining([
      ["Nam", "lent", 125_000, "2026-12-24", "2026-12-31", bank, "Bách hóa 24/12: Thịt, Rau"],
      ["Chị Lan", "lent", 52_500, "2026-12-24", "2026-12-31", bank, "Bách hóa 24/12: Rau, Bia"],
    ]),
  );
});

it("bạn không có phần thì chỉ ghi khoản nợ", async () => {
  const { user, cash } = await newLedger();
  const saved = await saveSmart(user, saveSmartSchema.parse({ source: "ocr", transactions: [], split: { walletId: cash, date: "2026-12-24", people: [people[0]] } }), null);
  expect(saved).toMatchObject({ count: 0, ids: [] });
  expect((await balances(user.id))["Tiền mặt"]).toBe(200_000 - 125_000);
});

it("một chỗ sai thì không ghi gì: ví đã cất, ngày sau hôm nay", async () => {
  const { user, bank, food } = await newLedger();
  const tx = [{ type: "expense", amount: 10_000, date: "2026-12-24", note: "", walletId: bank, categoryId: food }];
  await db.wallet.update({ where: { id: bank }, data: { isArchived: true } });
  await expect(saveSmart(user, saveSmartSchema.parse({ source: "ocr", transactions: [], split: { walletId: bank, date: "2026-12-24", people } }), null)).rejects.toThrow("Chọn ví bạn đã trả hóa đơn");
  await db.wallet.update({ where: { id: bank }, data: { isArchived: false } });
  await expect(saveSmart(user, saveSmartSchema.parse({ source: "ocr", transactions: tx, split: { walletId: bank, date: "2999-01-01", people } }), null)).rejects.toThrow("sau hôm nay");
  expect(await db.transaction.count({ where: { userId: user.id } })).toBe(0);
  expect(await db.debt.count({ where: { userId: user.id } })).toBe(0);
});

it("kiểm dữ liệu chia tiền", () => {
  const parse = (over: object) => saveSmartSchema.safeParse({ source: "ocr", transactions: [], split: { walletId: 1, date: "2026-12-24", people, ...over } });
  expect(parse({ people: [] }).error?.issues[0].message).toBe("Thêm ít nhất một người cùng trả");
  expect(parse({ dueDate: "2026-12-01" }).error?.issues[0].message).toBe("Ngày hẹn trả phải từ ngày trên hóa đơn trở đi");
  expect(saveSmartSchema.safeParse({ source: "voice", transactions: [], split: { walletId: 1, date: "2026-12-24", people } }).error?.issues[0].message).toBe("Chỉ chia tiền được cho hóa đơn");
  expect(saveSmartSchema.safeParse({ source: "ocr", transactions: [] }).error?.issues[0].message).toBe("Chưa có giao dịch nào để lưu");
});
