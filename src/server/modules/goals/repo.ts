import type { Prisma } from "@/generated/prisma/client";
import type { TransactionType } from "@/lib/types";
import { toDbDate } from "@/lib/dates";
import { ledger } from "@/server/ledger/context";
import { transactionData } from "../transactions/repo";
import type { TransactionInput } from "../transactions/schema";
import type { GoalUpdate } from "./schema";
import { tally } from "./tally";

const wallet = { select: { id: true, name: true } } as const;
export const goalSelect = {
  id: true, name: true, icon: true, note: true, targetAmount: true, startAmount: true, deadline: true, createdAt: true, walletId: true, wallet,
  transactions: {
    select: { id: true, type: true, amount: true, transactionDate: true, note: true, walletId: true, toWalletId: true, wallet, toWallet: wallet },
    orderBy: [{ transactionDate: "desc" }, { id: "desc" }],
  },
} satisfies Prisma.SavingsGoalSelect;
export type GoalRow = Prisma.SavingsGoalGetPayload<{ select: typeof goalSelect }>;

/** Các cột của mục tiêu. walletId riêng vì lúc tạo có thể là ví vừa tạo. */
const toData = (input: Omit<GoalUpdate, "walletId">) => ({
  name: input.name,
  icon: input.icon,
  targetAmount: BigInt(input.target),
  startAmount: BigInt(input.start),
  deadline: input.deadline ? toDbDate(input.deadline) : null,
  note: input.note,
});

type RawMove = { type: TransactionType; amount: bigint; wallet_id: number; to_wallet_id: number | null };

export const goalRepo = {
  list: (userId: number) => ledger().savingsGoal.findMany({ where: { userId }, select: goalSelect, orderBy: { id: "desc" } }),
  find: (userId: number, id: number) => ledger().savingsGoal.findFirst({ where: { id, userId }, select: goalSelect }),

  /** newWallet có giá trị: tạo ví Tiết kiệm mới cùng lúc, số có sẵn thành số dư đầu của ví. */
  create: (userId: number, input: Omit<GoalUpdate, "walletId">, walletId: number | null, newWallet?: string) =>
    ledger().$transaction(async (tx) => {
      const holder = newWallet
        ? (await tx.wallet.create({ data: { userId, name: newWallet, type: "savings", openingBalance: BigInt(input.start) }, select: { id: true } })).id
        : walletId;
      return tx.savingsGoal.create({ data: { ...toData(input), userId, walletId: holder }, select: { id: true } });
    }),
  update: (userId: number, id: number, input: GoalUpdate) =>
    ledger().savingsGoal.updateMany({ where: { id, userId }, data: { ...toData(input), walletId: input.walletId } }),

  /** Các giao dịch góp, rút vẫn giữ (tiền đã thật sự chuyển), chỉ bỏ gắn mục tiêu. */
  remove: (userId: number, id: number) =>
    ledger().$transaction(async (tx) => {
      await tx.transaction.updateMany({ where: { userId, goalId: id }, data: { goalId: null } });
      return tx.savingsGoal.deleteMany({ where: { id, userId } });
    }),

  /**
   * Ghi một lần góp, rút hoặc mua. Khóa dòng mục tiêu rồi đọc các giao dịch của nó, để hai lần rút gửi cùng lúc
   * không rút quá số đang có. Phải đọc bằng FOR UPDATE vì TiDB chụp dữ liệu từ lúc mở giao dịch.
   * Trả về null nếu mục tiêu không còn, "purchased" nếu đã mua, "over" nếu rút quá số đang có.
   */
  addEntry: (userId: number, goalId: number, kind: "deposit" | "withdraw" | "purchase", input: TransactionInput) =>
    ledger().$transaction(async (tx) => {
      const [goal] = await tx.$queryRaw<{ start_amount: bigint; wallet_id: number | null }[]>`SELECT start_amount, wallet_id FROM savings_goals WHERE id = ${goalId} AND user_id = ${userId} FOR UPDATE`;
      if (!goal) return null;
      const moves = await tx.$queryRaw<RawMove[]>`SELECT type, amount, wallet_id, to_wallet_id FROM transactions WHERE goal_id = ${goalId} FOR UPDATE`;
      const { saved, purchased } = tally(
        BigInt(goal.start_amount),
        goal.wallet_id,
        moves.map((m) => ({ type: m.type, amount: BigInt(m.amount), walletId: m.wallet_id, toWalletId: m.to_wallet_id })),
      );
      if (purchased) return "purchased" as const;
      if (kind === "withdraw" && BigInt(input.amount) > saved) return "over" as const;
      return tx.transaction.create({ data: { ...transactionData(input), userId, goalId }, select: { id: true } });
    }),
};
