import { fromDbDate, todayIn } from "@/lib/dates";
import type { CurrentUser, DayTotals, TransactionDto, TransactionPage } from "@/lib/types";
import { badRequest, notFound } from "@/server/http/errors";
import { categoryRepo } from "../categories/repo";
import { walletRepo } from "../wallets/repo";
import { ledger } from "@/server/ledger/context";
import { removeReceipt } from "../cloudinary/service";
import { transactionRepo, type TransactionOrigin, type TransactionRow } from "./repo";
import type { TransactionInput, TransactionQuery } from "./schema";

type Owner = Pick<CurrentUser, "id" | "timezone">;

export function toTransactionDto({ transactionDate, amount, ...row }: TransactionRow): TransactionDto {
  return { ...row, amount: Number(amount), date: fromDbDate(transactionDate) };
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

async function assertValid(owner: Owner, input: TransactionInput, keepWallets: number[] = []) {
  if (input.date > todayIn(owner.timezone)) throw badRequest("Chưa ghi được giao dịch cho ngày sau hôm nay", "date");
  await assertWallet(owner.id, input.walletId, "walletId", keepWallets);
  if (input.type === "transfer") return assertWallet(owner.id, input.toWalletId, "toWalletId", keepWallets);

  const category = await categoryRepo.findVisible(owner.id, input.categoryId);
  if (!category || category.type !== input.type) throw badRequest("Danh mục không hợp lệ", "categoryId");
}

export async function createTransaction(owner: Owner, input: TransactionInput) {
  await assertValid(owner, input);
  return transactionRepo.create(owner.id, input);
}

/**
 * Lưu nhiều giao dịch một lần: kiểm hết trước, rồi ghi tất cả hoặc không ghi gì.
 * origin là hàm thì chỉ chạy sau khi kiểm xong, ví dụ tải ảnh hóa đơn, để dữ liệu sai thì không tải ảnh thừa.
 */
export async function createTransactions(owner: Owner, inputs: TransactionInput[], origin: TransactionOrigin | (() => Promise<TransactionOrigin>)) {
  for (const input of inputs) await assertValid(owner, input);
  const extra = typeof origin === "function" ? await origin() : origin;
  return ledger().$transaction(inputs.map((input) => transactionRepo.create(owner.id, input, extra)));
}

export async function updateTransaction(owner: Owner, id: number, input: TransactionInput) {
  const current = await getTransaction(owner.id, id);
  await assertValid(owner, input, [current.wallet.id, ...(current.toWallet ? [current.toWallet.id] : [])]);
  await transactionRepo.update(owner.id, id, input);
}

export async function removeTransaction(userId: number, id: number) {
  const current = await transactionRepo.find(userId, id);
  const { count } = await transactionRepo.remove(userId, id);
  if (!count) throw notFound("giao dịch");
  if (current?.attachmentUrl) await removeReceipt(current.attachmentUrl);
}
