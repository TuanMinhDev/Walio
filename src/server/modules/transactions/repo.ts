import type { Prisma } from "@/generated/prisma/client";
import { monthRange, toDbDate } from "@/lib/dates";
import { db } from "@/server/db";
import type { TransactionInput, TransactionQuery } from "./schema";

export const transactionSelect = {
  id: true, type: true, amount: true, note: true, transactionDate: true, source: true,
  wallet: { select: { id: true, name: true } },
  toWallet: { select: { id: true, name: true } },
  category: { select: { id: true, name: true, icon: true } },
} satisfies Prisma.TransactionSelect;
export type TransactionRow = Prisma.TransactionGetPayload<{ select: typeof transactionSelect }>;

const newestFirst = [{ transactionDate: "desc" }, { id: "desc" }] satisfies Prisma.TransactionOrderByWithRelationInput[];

function searchFilter(q: string): Prisma.TransactionWhereInput {
  const digits = q.replace(/[.\sđ]/g, "");
  const isAmount = /^\d{1,12}$/.test(digits);
  return {
    OR: [
      { note: { contains: q } },
      { category: { name: { contains: q } } },
      { wallet: { name: { contains: q } } },
      ...(isAmount ? [{ amount: BigInt(digits) }] : []),
    ],
  };
}

function buildWhere(userId: number, f: Partial<TransactionQuery>): Prisma.TransactionWhereInput {
  const range = f.month && monthRange(f.month);
  const and: Prisma.TransactionWhereInput[] = [];
  if (f.q) and.push(searchFilter(f.q));
  if (f.walletId) and.push({ OR: [{ walletId: f.walletId }, { toWalletId: f.walletId }] });
  return {
    userId,
    type: f.type,
    categoryId: f.categoryId,
    ...(range ? { transactionDate: { gte: toDbDate(range.from), lte: toDbDate(range.to) } } : {}),
    AND: and,
  };
}

function toData(input: TransactionInput) {
  return {
    type: input.type,
    amount: BigInt(input.amount),
    note: input.note,
    transactionDate: toDbDate(input.date),
    walletId: input.walletId,
    toWalletId: input.type === "transfer" ? input.toWalletId : null,
    categoryId: input.type === "transfer" ? null : input.categoryId,
  };
}

export const transactionRepo = {
  find: (userId: number, id: number) => db.transaction.findFirst({ where: { id, userId }, select: transactionSelect }),
  page: (userId: number, f: TransactionQuery) =>
    db.transaction.findMany({
      where: buildWhere(userId, f),
      select: transactionSelect,
      orderBy: newestFirst,
      take: f.limit + 1,
      ...(f.cursor ? { cursor: { id: f.cursor, userId }, skip: 1 } : {}),
    }),
  count: (userId: number, f: TransactionQuery) => db.transaction.count({ where: buildWhere(userId, f) }),
  /** Tổng thu, chi của những ngày đang hiện, kể cả phần chưa tải hết. */
  dayTotals: (userId: number, f: TransactionQuery, dates: Date[]) =>
    db.transaction.groupBy({
      by: ["transactionDate", "type"],
      where: { ...buildWhere(userId, f), transactionDate: { in: dates } },
      _sum: { amount: true },
    }),
  create: (userId: number, input: TransactionInput) =>
    db.transaction.create({ data: { ...toData(input), userId }, select: { id: true } }),
  update: (userId: number, id: number, input: TransactionInput) =>
    db.transaction.updateMany({ where: { id, userId }, data: toData(input) }),
  remove: (userId: number, id: number) => db.transaction.deleteMany({ where: { id, userId } }),
};
