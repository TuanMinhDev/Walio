import { ledger } from "@/server/ledger/context";
import type { WalletInput, WalletUpdate } from "./schema";

const select = { id: true, name: true, type: true, openingBalance: true, isArchived: true } as const;

export const walletRepo = {
  list: (userId: number) => ledger().wallet.findMany({ where: { userId }, select, orderBy: { id: "asc" } }),
  find: (userId: number, id: number) => ledger().wallet.findFirst({ where: { id, userId }, select }),
  create: (userId: number, { openingBalance, ...data }: WalletInput) =>
    ledger().wallet.create({ data: { ...data, userId, openingBalance: BigInt(openingBalance) }, select }),
  update: (userId: number, id: number, { openingBalance, ...data }: WalletUpdate) =>
    ledger().wallet.updateMany({
      where: { id, userId },
      data: { ...data, ...(openingBalance === undefined ? {} : { openingBalance: BigInt(openingBalance) }) },
    }),
  remove: (userId: number, id: number) => ledger().wallet.deleteMany({ where: { id, userId } }),
  countTransactions: (userId: number, id: number) =>
    ledger().transaction.count({ where: { userId, OR: [{ walletId: id }, { toWalletId: id }] } }),

  /** Tổng tiền theo ví và loại giao dịch, dùng để tính số dư. */
  async movements(userId: number) {
    const [from, to] = await Promise.all([
      ledger().transaction.groupBy({ by: ["walletId", "type"], where: { userId }, _sum: { amount: true } }),
      ledger().transaction.groupBy({ by: ["toWalletId"], where: { userId, type: "transfer" }, _sum: { amount: true } }),
    ]);
    return { from, to };
  },
};
