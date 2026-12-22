import { monthRange, toDbDate } from "@/lib/dates";
import { ledger } from "@/server/ledger/context";
import { transactionSelect } from "../transactions/repo";

export type Flow = { income: number; expense: number };
type RawFlow = { bucket: string; type: "income" | "expense"; total: bigint };

function toFlowMap(rows: RawFlow[]) {
  const map = new Map<string, Flow>();
  for (const row of rows) {
    const flow = map.get(row.bucket) ?? { income: 0, expense: 0 };
    flow[row.type] = Number(row.total);
    map.set(row.bucket, flow);
  }
  return map;
}

export const reportRepo = {
  /** Thu, chi theo từng ngày. Khóa là YYYY-MM-DD. Chuyển ví không tính. */
  async byDay(userId: number, from: string, to: string) {
    return toFlowMap(
      await ledger().$queryRaw<RawFlow[]>`
        SELECT DATE_FORMAT(transaction_date, '%Y-%m-%d') AS bucket, type, CAST(SUM(amount) AS SIGNED) AS total
        FROM transactions
        WHERE user_id = ${userId} AND type <> 'transfer' AND transaction_date BETWEEN ${from} AND ${to}
        GROUP BY bucket, type`,
    );
  },
  /** Thu, chi theo tháng. Khóa là YYYY-MM. */
  async byMonth(userId: number, from: string, to: string) {
    return toFlowMap(
      await ledger().$queryRaw<RawFlow[]>`
        SELECT DATE_FORMAT(transaction_date, '%Y-%m') AS bucket, type, CAST(SUM(amount) AS SIGNED) AS total
        FROM transactions
        WHERE user_id = ${userId} AND type <> 'transfer' AND transaction_date BETWEEN ${from} AND ${to}
        GROUP BY bucket, type`,
    );
  },
  largestExpense(userId: number, month: string) {
    const { from, to } = monthRange(month);
    return ledger().transaction.findFirst({
      where: { userId, type: "expense", transactionDate: { gte: toDbDate(from), lte: toDbDate(to) } },
      select: transactionSelect,
      orderBy: [{ amount: "desc" }, { id: "asc" }],
    });
  },
};
