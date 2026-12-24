import type { PrismaClient } from "@/generated/prisma/client";
import { AppError, conflict } from "../http/errors";

export type MoveResult = { wallets: number; categories: number; transactions: number; budgets: number; debts: number; goals: number };

/** Bản sao không có id, để nơi nhận tự cấp id mới. */
function withoutId<T extends { id: number }>(row: T): Omit<T, "id"> {
  const copy: Partial<T> = { ...row };
  delete copy.id;
  return copy as Omit<T, "id">;
}

type Reader = Pick<PrismaClient, "wallet" | "category" | "transaction" | "budget" | "debt" | "debtPayment" | "savingsGoal">;

/** Mọi dòng sổ của một người. */
async function readLedger(client: Reader, userId: number) {
  const query = { where: { userId }, orderBy: { id: "asc" } } as const;
  const [wallets, categories, transactions, budgets, debts, payments, goals] = await Promise.all([
    client.wallet.findMany(query),
    client.category.findMany(query),
    client.transaction.findMany(query),
    client.budget.findMany(query),
    client.debt.findMany(query),
    client.debtPayment.findMany(query),
    client.savingsGoal.findMany(query),
  ]);
  return { wallets, categories, transactions, budgets, debts, payments, goals };
}
type Rows = Awaited<ReturnType<typeof readLedger>>;
const TABLES = ["wallets", "categories", "transactions", "budgets", "debts", "payments", "goals"] as const satisfies (keyof Rows)[];

/** Mỗi dòng thành một chuỗi gồm mọi cột (số tiền, ngày, giờ tạo, giờ sửa…), xếp thứ tự để so hai bên không cần cùng thứ tự. */
const prints = (rows: object[]) =>
  rows.map((row) => JSON.stringify(Object.entries(row).sort(([a], [b]) => (a < b ? -1 : 1)), (_, v) => (typeof v === "bigint" ? v.toString() : v))).sort();

/** Hai bên giống nhau từng dòng, từng cột. */
export function sameRows(a: object[], b: object[]) {
  const [x, y] = [prints(a), prints(b)];
  return x.length === y.length && x.every((line, i) => line === y[i]);
}

/** Xóa sổ của một người, theo thứ tự khóa ngoại: lần trả và khoản nợ, giao dịch, rồi mục tiêu, ví sau cùng. Trả về số dòng đã xóa. */
async function deleteLedger(client: Reader, userId: number): Promise<Record<keyof Rows, number>> {
  const query = { where: { userId } };
  const payments = (await client.debtPayment.deleteMany(query)).count;
  const debts = (await client.debt.deleteMany(query)).count;
  const transactions = (await client.transaction.deleteMany(query)).count;
  const goals = (await client.savingsGoal.deleteMany(query)).count;
  const budgets = (await client.budget.deleteMany(query)).count;
  const categories = (await client.category.deleteMany(query)).count;
  const wallets = (await client.wallet.deleteMany(query)).count;
  return { wallets, categories, transactions, budgets, debts, payments, goals };
}

/** Sổ lớn chép qua TiDB ở xa lâu hơn mức chờ mặc định. */
const TX = { maxWait: 15_000, timeout: 120_000 };

/**
 * Chuyển toàn bộ sổ của một người từ DB này sang DB kia.
 * Ví, danh mục riêng, mục tiêu tiết kiệm, giao dịch, ngân sách, khoản nợ và các lần trả được cấp id mới ở nơi nhận (id cũ có thể đã thuộc về người khác ở đó),
 * rồi nối lại cho đúng. Danh mục mặc định giữ id vì hai nơi dùng chung một bộ id.
 * DB đích phải đã có bảng, danh mục mặc định và dòng tài khoản.
 *
 * Để không mất dòng nào:
 * 1. Chép xong thì đọc lại nơi nhận, so từng dòng từng cột với bản gốc.
 * 2. Khóa các dòng ở nơi cũ, đọc lại và so với lúc bắt đầu chép: có dòng vừa thêm, sửa, xóa thì dừng.
 * 3. Xóa ở nơi cũ rồi gọi commit (ghi lựa chọn DB mới) trong cùng một giao dịch DB: commit lỗi thì nơi cũ còn nguyên.
 * Dừng ở bước nào thì bản chép dở cũng bị xóa, sổ vẫn ở chỗ cũ.
 */
export async function moveLedger(userId: number, from: PrismaClient, to: PrismaClient, commit: () => Promise<void> = async () => {}): Promise<MoveResult> {
  const source = await readLedger(from, userId);
  const { wallets, categories, transactions, budgets, debts, payments, goals } = source;
  const result = { wallets: wallets.length, categories: categories.length, transactions: transactions.length, budgets: budgets.length, debts: debts.length, goals: goals.length };
  if (TABLES.every((t) => !source[t].length)) {
    await commit();
    return result;
  }
  // Nơi nhận phải chưa có gì của người này: nhờ vậy lỗi giữa chừng thì xóa bản chép dở mà không đụng dữ liệu khác.
  const before = await readLedger(to, userId);
  if (TABLES.some((t) => before[t].length)) throw conflict("Kho đích đã có sổ của tài khoản này, không chép đè được.");

  // Danh mục mặc định mà sổ đang dùng nhưng nơi nhận còn thiếu: chép theo, giữ id, kèm danh mục chính của chúng.
  const own = new Set(categories.map((c) => c.id));
  const notOwn = (id: number | null): id is number => id !== null && !own.has(id);
  const usedSystem = [...new Set([...transactions.map((t) => t.categoryId), ...budgets.map((b) => b.categoryId), ...categories.map((c) => c.parentId)])].filter(notOwn);
  const used = usedSystem.length ? await from.category.findMany({ where: { id: { in: usedSystem }, userId: null } }) : [];
  const parents = [...new Set(used.map((c) => c.parentId))].filter((id): id is number => id !== null && !usedSystem.includes(id));
  const system = [...(parents.length ? await from.category.findMany({ where: { id: { in: parents }, userId: null } }) : []), ...used]
    .sort((a, b) => Number(a.parentId !== null) - Number(b.parentId !== null));

  const expected = await to.$transaction(async (tx) => {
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
    const newTransactions = transactions.map((t) => ({
      ...withoutId(t),
      walletId: walletIds.get(t.walletId)!,
      toWalletId: wallet(t.toWalletId),
      categoryId: category(t.categoryId),
      goalId: t.goalId === null ? null : goalIds.get(t.goalId)!,
    }));
    if (newTransactions.length) await tx.transaction.createMany({ data: newTransactions });
    const newBudgets = budgets.map((b) => ({ ...withoutId(b), categoryId: category(b.categoryId), scopeKey: category(b.categoryId) ?? 0 }));
    if (newBudgets.length) await tx.budget.createMany({ data: newBudgets });
    const debtIds = new Map<number, number>();
    for (const debt of debts) {
      debtIds.set(debt.id, (await tx.debt.create({ data: { ...withoutId(debt), walletId: wallet(debt.walletId) }, select: { id: true } })).id);
    }
    const newPayments = payments.map((p) => ({ ...withoutId(p), debtId: debtIds.get(p.debtId)!, walletId: wallet(p.walletId) }));
    if (newPayments.length) await tx.debtPayment.createMany({ data: newPayments });
    // Nội dung nơi nhận phải có: bản gốc với các id đã nối lại.
    return {
      wallets: wallets.map((w) => ({ ...w, id: walletIds.get(w.id)! })),
      categories: categories.map((c) => ({ ...c, id: categoryIds.get(c.id)!, parentId: category(c.parentId) })),
      goals: goals.map((g) => ({ ...g, id: goalIds.get(g.id)!, walletId: wallet(g.walletId) })),
      debts: debts.map((d) => ({ ...d, id: debtIds.get(d.id)!, walletId: wallet(d.walletId) })),
      transactions: newTransactions, budgets: newBudgets, payments: newPayments,
    };
  }, TX);

  try {
    const copied = await readLedger(to, userId);
    const actual = { ...copied, transactions: copied.transactions.map(withoutId), budgets: copied.budgets.map(withoutId), payments: copied.payments.map(withoutId) };
    const wrong = TABLES.find((t) => !sameRows(expected[t], actual[t]));
    if (wrong) {
      console.error(`Chuyển sổ ${userId}: bảng ${wrong} chép sang không khớp`);
      throw new AppError(500, "Bản chép ở kho mới không khớp với bản gốc. Chưa đổi gì, sổ vẫn ở chỗ cũ.");
    }
    // ReadCommitted: đọc sau khi khóa phải thấy cả dòng vừa ghi xong, không lấy ảnh chụp từ lúc mở giao dịch.
    await from.$transaction(async (tx) => {
      for (const table of ["wallets", "categories", "transactions", "budgets", "debts", "debt_payments", "savings_goals"]) {
        await tx.$queryRawUnsafe(`SELECT id FROM ${table} WHERE user_id = ? FOR UPDATE`, userId);
      }
      const now = await readLedger(tx, userId);
      if (!TABLES.every((t) => sameRows(source[t], now[t]))) throw changedMeanwhile();
      // Đếm lại số dòng xóa: dòng chen vào sau khi so cũng làm giao dịch này bị hủy.
      const removed = await deleteLedger(tx, userId);
      if (TABLES.some((t) => removed[t] !== source[t].length)) throw changedMeanwhile();
      await commit();
    }, { ...TX, isolationLevel: "ReadCommitted" });
  } catch (error) {
    await to.$transaction((tx) => deleteLedger(tx, userId), TX).catch((back) => console.error("Chưa xóa được bản chép dở:", back));
    throw error;
  }
  return result;
}

const changedMeanwhile = () => conflict("Người này vừa ghi thêm dữ liệu trong lúc chuyển. Chưa đổi gì, bạn bấm chuyển lại.");
