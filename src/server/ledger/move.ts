import type { PrismaClient } from "@/generated/prisma/client";
import { conflict } from "../http/errors";

export type MoveResult = { wallets: number; categories: number; transactions: number; budgets: number; debts: number; goals: number };

/** Bản sao không có id, để nơi nhận tự cấp id mới. */
function withoutId<T extends { id: number }>(row: T): Omit<T, "id"> {
  const copy: Partial<T> = { ...row };
  delete copy.id;
  return copy as Omit<T, "id">;
}

/** Có dữ liệu sổ nào của người này trong DB không. */
export async function hasLedgerData(client: PrismaClient, userId: number) {
  const [wallets, transactions, debts, goals] = await Promise.all([
    client.wallet.count({ where: { userId } }),
    client.transaction.count({ where: { userId } }),
    client.debt.count({ where: { userId } }),
    client.savingsGoal.count({ where: { userId } }),
  ]);
  return wallets + transactions + debts + goals > 0;
}

/**
 * Chuyển toàn bộ sổ của một người từ DB này sang DB kia.
 * Ví, danh mục riêng, mục tiêu tiết kiệm, giao dịch, ngân sách, khoản nợ và các lần trả được cấp id mới ở nơi nhận (id cũ có thể đã thuộc về người khác ở đó),
 * rồi nối lại cho đúng. Danh mục mặc định giữ id vì hai nơi dùng chung một bộ id.
 * Chép xong và đếm lại đủ mới xóa ở nơi cũ. DB đích phải đã có bảng, danh mục mặc định và dòng tài khoản.
 */
export async function moveLedger(userId: number, from: PrismaClient, to: PrismaClient): Promise<MoveResult> {
  const where = { userId };
  const [wallets, categories, transactions, budgets, debts, payments, goals] = await Promise.all([
    from.wallet.findMany({ where, orderBy: { id: "asc" } }),
    from.category.findMany({ where, orderBy: { id: "asc" } }),
    from.transaction.findMany({ where, orderBy: { id: "asc" } }),
    from.budget.findMany({ where, orderBy: { id: "asc" } }),
    from.debt.findMany({ where, orderBy: { id: "asc" } }),
    from.debtPayment.findMany({ where, orderBy: { id: "asc" } }),
    from.savingsGoal.findMany({ where, orderBy: { id: "asc" } }),
  ]);
  const result = { wallets: wallets.length, categories: categories.length, transactions: transactions.length, budgets: budgets.length, debts: debts.length, goals: goals.length };
  if (!wallets.length && !categories.length && !transactions.length && !budgets.length && !debts.length && !goals.length) return result;
  if (await hasLedgerData(to, userId)) throw conflict("Kho đích đã có sổ của tài khoản này, không chép đè được.");

  // Danh mục mặc định mà sổ đang dùng nhưng nơi nhận còn thiếu: chép theo, giữ id, kèm danh mục chính của chúng.
  const own = new Set(categories.map((c) => c.id));
  const notOwn = (id: number | null): id is number => id !== null && !own.has(id);
  const usedSystem = [...new Set([...transactions.map((t) => t.categoryId), ...budgets.map((b) => b.categoryId), ...categories.map((c) => c.parentId)])].filter(notOwn);
  const used = usedSystem.length ? await from.category.findMany({ where: { id: { in: usedSystem }, userId: null } }) : [];
  const parents = [...new Set(used.map((c) => c.parentId))].filter((id): id is number => id !== null && !usedSystem.includes(id));
  const system = [...(parents.length ? await from.category.findMany({ where: { id: { in: parents }, userId: null } }) : []), ...used]
    .sort((a, b) => Number(a.parentId !== null) - Number(b.parentId !== null));

  await to.$transaction(async (tx) => {
    for (const category of system) await tx.category.createMany({ data: [category], skipDuplicates: true });
    const walletIds = new Map<number, number>();
    for (const wallet of wallets) walletIds.set(wallet.id, (await tx.wallet.create({ data: withoutId(wallet), select: { id: true } })).id);
    // Danh mục riêng: danh mục chính trước, danh mục phụ sau để nối được vào id mới của danh mục chính.
    const categoryIds = new Map<number, number>();
    const category = (id: number | null) => (id === null ? null : (categoryIds.get(id) ?? id));
    const ownMainsFirst = [...categories].sort((a, b) => Number(own.has(a.parentId ?? 0)) - Number(own.has(b.parentId ?? 0)));
    for (const row of ownMainsFirst) {
      categoryIds.set(row.id, (await tx.category.create({ data: { ...withoutId(row), parentId: category(row.parentId) }, select: { id: true } })).id);
    }
    const wallet = (id: number | null) => (id === null ? null : walletIds.get(id)!);
    // Mục tiêu trước giao dịch, vì giao dịch góp, rút, mua trỏ tới mục tiêu.
    const goalIds = new Map<number, number>();
    for (const goal of goals) {
      goalIds.set(goal.id, (await tx.savingsGoal.create({ data: { ...withoutId(goal), walletId: wallet(goal.walletId) }, select: { id: true } })).id);
    }
    if (transactions.length) {
      await tx.transaction.createMany({
        data: transactions.map((t) => ({
          ...withoutId(t),
          walletId: walletIds.get(t.walletId)!,
          toWalletId: wallet(t.toWalletId),
          categoryId: category(t.categoryId),
          goalId: t.goalId === null ? null : goalIds.get(t.goalId)!,
        })),
      });
    }
    if (budgets.length) {
      await tx.budget.createMany({
        data: budgets.map((b) => ({ ...withoutId(b), categoryId: category(b.categoryId), scopeKey: category(b.categoryId) ?? 0 })),
      });
    }
    const debtIds = new Map<number, number>();
    for (const debt of debts) {
      debtIds.set(debt.id, (await tx.debt.create({ data: { ...withoutId(debt), walletId: wallet(debt.walletId) }, select: { id: true } })).id);
    }
    if (payments.length) {
      await tx.debtPayment.createMany({ data: payments.map((p) => ({ ...withoutId(p), debtId: debtIds.get(p.debtId)!, walletId: wallet(p.walletId) })) });
    }
  });

  const [w, c, t, b, d, p, g] = await Promise.all([
    to.wallet.count({ where }), to.category.count({ where }), to.transaction.count({ where }), to.budget.count({ where }),
    to.debt.count({ where }), to.debtPayment.count({ where }), to.savingsGoal.count({ where }),
  ]);
  if (w !== wallets.length || c !== categories.length || t !== transactions.length || b !== budgets.length || d !== debts.length || p !== payments.length || g !== goals.length) {
    throw new Error("Chép sang kho mới không đủ, dữ liệu cũ được giữ nguyên.");
  }
  // Xóa theo thứ tự khóa ngoại: giao dịch và khoản nợ trước, rồi mục tiêu, ví sau cùng. Xóa khoản nợ thì các lần trả đi theo.
  await from.$transaction([
    from.debt.deleteMany({ where }),
    from.transaction.deleteMany({ where }),
    from.savingsGoal.deleteMany({ where }),
    from.budget.deleteMany({ where }),
    from.category.deleteMany({ where }),
    from.wallet.deleteMany({ where }),
  ]);
  return result;
}
