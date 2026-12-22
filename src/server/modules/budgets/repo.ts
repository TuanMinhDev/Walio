import { monthRange, toDbDate } from "@/lib/dates";
import { ledger } from "@/server/ledger/context";
import { retryOnConflict } from "@/server/db-retry";

export type BudgetRow = { categoryId: number | null; amount: bigint };

export const budgetRepo = {
  list: (userId: number, month: string): Promise<BudgetRow[]> =>
    ledger().budget.findMany({ where: { userId, month }, select: { categoryId: true, amount: true } }),

  /** Thay toàn bộ ngân sách của tháng trong một lần, lỗi giữa chừng thì giữ nguyên bản cũ. */
  replace: (userId: number, month: string, rows: BudgetRow[]) =>
    retryOnConflict(() =>
      ledger().$transaction(
        [
          ledger().budget.deleteMany({ where: { userId, month } }),
          ledger().budget.createMany({ data: rows.map((r) => ({ ...r, userId, month, scopeKey: r.categoryId ?? 0 })) }),
        ],
        // Mức mặc định của MySQL khóa cả khoảng trống, làm người dùng khác nhau vướng nhau.
        { isolationLevel: "ReadCommitted" },
      ),
    ),

  async spentByCategory(userId: number, month: string) {
    const { from, to } = monthRange(month);
    const rows = await ledger().transaction.groupBy({
      by: ["categoryId"],
      where: { userId, type: "expense", transactionDate: { gte: toDbDate(from), lte: toDbDate(to) } },
      _sum: { amount: true },
    });
    return new Map(rows.map((r) => [r.categoryId, Number(r._sum.amount ?? 0n)]));
  },
};
