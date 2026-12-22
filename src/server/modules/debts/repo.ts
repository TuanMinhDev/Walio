import type { Prisma } from "@/generated/prisma/client";
import { toDbDate } from "@/lib/dates";
import { ledger } from "@/server/ledger/context";
import type { DebtInput, DebtPaymentInput, DebtUpdate } from "./schema";

const wallet = { select: { id: true, name: true } } as const;
export const debtSelect = {
  id: true, direction: true, person: true, amount: true, startDate: true, dueDate: true, note: true, wallet,
  payments: { select: { id: true, amount: true, paymentDate: true, note: true, wallet }, orderBy: [{ paymentDate: "desc" }, { id: "desc" }] },
} satisfies Prisma.DebtSelect;
export type DebtRow = Prisma.DebtGetPayload<{ select: typeof debtSelect }>;

const toData = (input: DebtUpdate) => ({
  person: input.person,
  amount: BigInt(input.amount),
  startDate: toDbDate(input.startDate),
  dueDate: input.dueDate ? toDbDate(input.dueDate) : null,
  walletId: input.walletId,
  note: input.note,
});

export const debtRepo = {
  list: (userId: number) => ledger().debt.findMany({ where: { userId }, select: debtSelect, orderBy: { id: "desc" } }),
  find: (userId: number, id: number) => ledger().debt.findFirst({ where: { id, userId }, select: debtSelect }),
  create: (userId: number, input: DebtInput) =>
    ledger().debt.create({ data: { ...toData(input), direction: input.direction, userId }, select: { id: true } }),
  update: (userId: number, id: number, input: DebtUpdate) => ledger().debt.updateMany({ where: { id, userId }, data: toData(input) }),
  remove: (userId: number, id: number) => ledger().debt.deleteMany({ where: { id, userId } }),

  /**
   * Ghi một lần trả. Khóa dòng khoản nợ trước rồi mới cộng, để hai lần trả gửi cùng lúc không vượt số nợ.
   * Phải đọc bằng FOR UPDATE: TiDB chụp dữ liệu từ lúc mở giao dịch, đọc thường sẽ không thấy lần trả bên kia vừa ghi.
   * Trả về null nếu khoản nợ không còn, "over" nếu trả quá số còn lại.
   */
  addPayment: (userId: number, debtId: number, input: DebtPaymentInput) =>
    ledger().$transaction(async (tx) => {
      const [debt] = await tx.$queryRaw<{ amount: bigint }[]>`SELECT amount FROM debts WHERE id = ${debtId} AND user_id = ${userId} FOR UPDATE`;
      if (!debt) return null;
      const paid = await tx.$queryRaw<{ amount: bigint }[]>`SELECT amount FROM debt_payments WHERE debt_id = ${debtId} FOR UPDATE`;
      const total = paid.reduce((sum, p) => sum + BigInt(p.amount), 0n);
      if (total + BigInt(input.amount) > BigInt(debt.amount)) return "over" as const;
      return tx.debtPayment.create({
        data: { debtId, userId, amount: BigInt(input.amount), paymentDate: toDbDate(input.date), walletId: input.walletId, note: input.note },
        select: { id: true },
      });
    }),
  removePayment: (userId: number, debtId: number, id: number) => ledger().debtPayment.deleteMany({ where: { id, debtId, userId } }),
};
