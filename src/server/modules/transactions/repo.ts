import type { Prisma } from "@/generated/prisma/client";
import { monthRange, toDbDate } from "@/lib/dates";
import { ledger } from "@/server/ledger/context";
import type { TransactionInput, TransactionQuery } from "./schema";

export const transactionSelect = {
  id: true, type: true, amount: true, note: true, icon: true, transactionDate: true, source: true, attachmentUrl: true,
  wallet: { select: { id: true, name: true } },
  toWallet: { select: { id: true, name: true } },
  category: { select: { id: true, name: true, icon: true, parent: { select: { id: true, name: true } } } },
  goal: { select: { id: true, name: true, icon: true, walletId: true } },
} satisfies Prisma.TransactionSelect;
export type TransactionRow = Prisma.TransactionGetPayload<{ select: typeof transactionSelect }>;
/** Cách nhập và ảnh hóa đơn, chỉ đặt lúc tạo. */
export type TransactionOrigin = { source?: "manual" | "voice" | "ocr"; attachmentUrl?: string | null };

const newestFirst = [{ transactionDate: "desc" }, { id: "desc" }] satisfies Prisma.TransactionOrderByWithRelationInput[];

function searchFilter(q: string): Prisma.TransactionWhereInput {
  const digits = q.replace(/[.\sđ]/g, "");
  const isAmount = /^\d{1,12}$/.test(digits);
  return {
    OR: [
      { note: { contains: q } },
      { category: { name: { contains: q } } },
      { category: { parent: { name: { contains: q } } } },
      { wallet: { name: { contains: q } } },
      ...(isAmount ? [{ amount: BigInt(digits) }] : []),
    ],
  };
}

function buildWhere(userId: number, f: Partial<TransactionQuery>): Prisma.TransactionWhereInput {
  const range = f.month && monthRange(f.month);
  const and: Prisma.TransactionWhereInput[] = [];
  if (f.from) and.push({ transactionDate: { gte: toDbDate(f.from) } });
  if (f.to) and.push({ transactionDate: { lte: toDbDate(f.to) } });
  if (f.q) and.push(searchFilter(f.q));
  if (f.walletId) and.push({ OR: [{ walletId: f.walletId }, { toWalletId: f.walletId }] });
  // Lọc theo danh mục chính thì gồm cả các danh mục phụ của nó.
  if (f.categoryId) and.push({ OR: [{ categoryId: f.categoryId }, { category: { parentId: f.categoryId } }] });
  return {
    userId,
    type: f.type,
    ...(range ? { transactionDate: { gte: toDbDate(range.from), lte: toDbDate(range.to) } } : {}),
    AND: and,
  };
}

/** Các cột của một giao dịch, dùng chung với lần góp, rút, mua của mục tiêu tiết kiệm. */
export function transactionData(input: TransactionInput) {
  return {
    type: input.type,
    amount: BigInt(input.amount),
    note: input.note,
    transactionDate: toDbDate(input.date),
    walletId: input.walletId,
    toWalletId: input.type === "transfer" ? input.toWalletId : null,
    categoryId: input.type === "transfer" ? null : input.categoryId,
    icon: input.type === "transfer" ? null : (input.icon ?? null),
  };
}

export const transactionRepo = {
  find: (userId: number, id: number) => ledger().transaction.findFirst({ where: { id, userId }, select: transactionSelect }),
  page: (userId: number, f: TransactionQuery) =>
    ledger().transaction.findMany({
      where: buildWhere(userId, f),
      select: transactionSelect,
      orderBy: newestFirst,
      take: f.limit + 1,
      ...(f.cursor ? { cursor: { id: f.cursor, userId }, skip: 1 } : {}),
    }),
  count: (userId: number, f: TransactionQuery) => ledger().transaction.count({ where: buildWhere(userId, f) }),
  /** Tổng thu, chi của những ngày đang hiện, kể cả phần chưa tải hết. */
  dayTotals: (userId: number, f: TransactionQuery, dates: Date[]) =>
    ledger().transaction.groupBy({
      by: ["transactionDate", "type"],
      where: { ...buildWhere(userId, f), transactionDate: { in: dates } },
      _sum: { amount: true },
    }),
  create: (userId: number, input: TransactionInput, origin: TransactionOrigin = {}) =>
    ledger().transaction.create({ data: { ...transactionData(input), ...origin, userId }, select: { id: true } }),
  /** keepGoal = false: bỏ gắn mục tiêu, vì giao dịch đã sửa không còn là lần góp, rút hay mua của mục tiêu đó. */
  update: (userId: number, id: number, input: TransactionInput, keepGoal = true) =>
    ledger().transaction.updateMany({ where: { id, userId }, data: { ...transactionData(input), ...(keepGoal ? {} : { goalId: null }) } }),
  remove: (userId: number, id: number) => ledger().transaction.deleteMany({ where: { id, userId } }),
};
