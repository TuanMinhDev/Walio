import { fromDbDate, todayIn } from "@/lib/dates";
import type { CurrentUser, DayTotals, TransactionDto, TransactionPage } from "@/lib/types";
import { badRequest, notFound } from "@/server/http/errors";
import { categoryRepo } from "../categories/repo";
import { walletRepo } from "../wallets/repo";
import { ledger } from "@/server/ledger/context";
import { removeReceipt } from "../cloudinary/service";
import { entryKind } from "../goals/tally";
import { checkBudgets } from "../push/budget-alert";
import { transactionRepo, type TransactionOrigin, type TransactionRow } from "./repo";
import type { TransactionInput, TransactionQuery } from "./schema";

type Owner = Pick<CurrentUser, "id" | "timezone">;

export function toTransactionDto({ transactionDate, amount, goal, ...row }: TransactionRow): TransactionDto {
  const linked = goal && { id: goal.id, name: goal.name, icon: goal.icon, kind: entryKind(goal.walletId, { type: row.type, walletId: row.wallet.id, toWalletId: row.toWallet?.id ?? null }) };
  return { ...row, amount: Number(amount), date: fromDbDate(transactionDate), goal: linked };
}

export async function listTransactions(userId: number, query: TransactionQuery): Promise<TransactionPage> {
  const [rows, total] = await Promise.all([transactionRepo.page(userId, query), transactionRepo.count(userId, query)]);
  const hasMore = rows.length > query.limit;
  const page = rows.slice(0, query.limit);

  const dates = [...new Map(page.map((r) => [r.transactionDate.getTime(), r.transactionDate])).values()];
  const totals: DayTotals = {};
  for (const row of dates.length ? await transactionRepo.dayTotals(userId, query, dates) : []) {
    const day = (totals[fromDbDate(row.transactionDate)] ??= { income: 0, expense: 0 });
    if (row.type !== "transfer") day[row.type] = Number(row._sum.amount ?? 0n);
  }
  return { items: page.map(toTransactionDto), dayTotals: totals, total, nextCursor: hasMore ? page[page.length - 1].id : null };
}

export async function getTransaction(userId: number, id: number) {
  const row = await transactionRepo.find(userId, id);
  if (!row) throw notFound("giao dịch");
  return toTransactionDto(row);
}

/** keepWallets: ví đang gắn với giao dịch cũ, được giữ dù ví đã cất. */
async function assertWallet(userId: number, id: number, field: string, keepWallets: number[]) {
  const wallet = await walletRepo.find(userId, id);
  if (!wallet) throw badRequest("Ví không tồn tại", field);
  if (wallet.isArchived && !keepWallets.includes(id)) throw badRequest("Ví này đã cất, bạn chọn ví khác", field);
}

export async function assertTransactionValid(owner: Owner, input: TransactionInput, keepWallets: number[] = []) {
  if (input.date > todayIn(owner.timezone)) throw badRequest("Chưa ghi được giao dịch cho ngày sau hôm nay", "date");
  await assertWallet(owner.id, input.walletId, "walletId", keepWallets);
  if (input.type === "transfer") return assertWallet(owner.id, input.toWalletId, "toWalletId", keepWallets);

  const category = await categoryRepo.findVisible(owner.id, input.categoryId);
  if (!category || category.type !== input.type) throw badRequest("Danh mục không hợp lệ", "categoryId");
}

/** Khoản chi mới hoặc vừa sửa: xem ngân sách tháng này có chạm mức cần báo không. */
const afterSpend = (owner: Owner, inputs: TransactionInput[]) => {
  const dates = inputs.filter((i) => i.type === "expense").map((i) => i.date);
  return dates.length ? checkBudgets(owner, dates) : undefined;
};

export async function createTransaction(owner: Owner, input: TransactionInput) {
  await assertTransactionValid(owner, input);
  const created = await transactionRepo.create(owner.id, input);
  await afterSpend(owner, [input]);
  return created;
}

/**
 * Lưu nhiều giao dịch một lần: kiểm hết trước, rồi ghi tất cả hoặc không ghi gì.
 * origin là hàm thì chỉ chạy sau khi kiểm xong, ví dụ tải ảnh hóa đơn, để dữ liệu sai thì không tải ảnh thừa.
 */
export async function createTransactions(owner: Owner, inputs: TransactionInput[], origin: TransactionOrigin | (() => Promise<TransactionOrigin>)) {
  for (const input of inputs) await assertTransactionValid(owner, input);
  const extra = typeof origin === "function" ? await origin() : origin;
  const created = await ledger().$transaction(inputs.map((input) => transactionRepo.create(owner.id, input, extra)));
  await afterSpend(owner, inputs);
  return created;
}

export async function updateTransaction(owner: Owner, id: number, input: TransactionInput) {
  const row = await transactionRepo.find(owner.id, id);
  if (!row) throw notFound("giao dịch");
  await assertTransactionValid(owner, input, [row.wallet.id, ...(row.toWallet ? [row.toWallet.id] : [])]);
  // Sửa thành giao dịch không còn đi qua ví giữ tiền (hoặc không còn là khoản chi lúc mua) thì thôi gắn mục tiêu.
  const keepGoal = !row.goal || entryKind(row.goal.walletId, { type: input.type, walletId: input.walletId, toWalletId: input.type === "transfer" ? input.toWalletId : null }) !== null;
  await transactionRepo.update(owner.id, id, input, keepGoal);
  await afterSpend(owner, [input]);
}

export async function removeTransaction(userId: number, id: number) {
  const current = await transactionRepo.find(userId, id);
  const { count } = await transactionRepo.remove(userId, id);
  if (!count) throw notFound("giao dịch");
  if (current?.attachmentUrl) await removeReceipt(current.attachmentUrl);
}
