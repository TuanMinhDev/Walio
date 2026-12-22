import { addMonths, daysInMonth, monthOf, toDbDate, todayIn } from "../../src/lib/dates";
import { db } from "../../src/server/db";
import { BUDGET, HISTORY, PREVIOUS_MONTH, THIS_MONTH, WALLETS, type DemoRow } from "./demo-data";

/** Nạp sổ mẫu cho tháng hiện tại và 5 tháng trước. Bỏ những ngày chưa tới. */
export async function seedDemoData(userId: number) {
  const today = todayIn("Asia/Ho_Chi_Minh");
  const month = monthOf(today);
  const wallets = new Map<string, number>();
  for (const { name, type, opening } of WALLETS) {
    const wallet = await db.wallet.create({ data: { userId, name, type, openingBalance: BigInt(opening * 1000) } });
    wallets.set(name, wallet.id);
  }
  const categories = new Map((await db.category.findMany({ where: { userId: null } })).map((c) => [c.name, c.id]));

  const toData = (m: string, [day, type, thousands, category, note, wallet, toWallet]: DemoRow) => ({
    userId, type, note,
    amount: BigInt(thousands * 1000),
    transactionDate: toDbDate(`${m}-${String(Math.min(day, daysInMonth(m))).padStart(2, "0")}`),
    walletId: wallets.get(wallet)!,
    toWalletId: toWallet ? wallets.get(toWallet)! : null,
    categoryId: category ? categories.get(category)! : null,
  });
  const rows = [
    ...HISTORY.flatMap((list, i) => list.map((r) => toData(addMonths(month, i - HISTORY.length - 1), r))),
    ...PREVIOUS_MONTH.map((r) => toData(addMonths(month, -1), r)),
    ...THIS_MONTH.map((r) => toData(month, r)),
  ].filter((r) => r.transactionDate <= toDbDate(today));
  await db.transaction.createMany({ data: rows.sort((a, b) => a.transactionDate.getTime() - b.transactionDate.getTime()) });

  await db.budget.createMany({
    data: Object.entries(BUDGET).map(([name, thousands]) => {
      const categoryId = categories.get(name)!;
      return { userId, month, categoryId, scopeKey: categoryId, amount: BigInt(thousands * 1000) };
    }),
  });
  console.log(`Sổ mẫu: ${rows.length} giao dịch, ${WALLETS.length} ví`);
}
