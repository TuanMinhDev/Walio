import { fromDbDate, todayIn } from "@/lib/dates";
import type { CurrentUser, DebtDto, DebtList } from "@/lib/types";
import { badRequest, notFound } from "@/server/http/errors";
import { walletRepo } from "../wallets/repo";
import { debtRepo, type DebtRow } from "./repo";
import type { DebtInput, DebtPaymentInput, DebtUpdate } from "./schema";

type Owner = Pick<CurrentUser, "id" | "timezone">;

function toDto(row: DebtRow, today: string): DebtDto {
  const amount = Number(row.amount);
  const payments = row.payments.map((p) => ({ id: p.id, amount: Number(p.amount), date: fromDbDate(p.paymentDate), note: p.note, wallet: p.wallet }));
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  const dueDate = row.dueDate && fromDbDate(row.dueDate);
  const isSettled = paid >= amount;
  return {
    id: row.id, direction: row.direction, person: row.person, note: row.note, amount, paid,
    remaining: Math.max(0, amount - paid),
    startDate: fromDbDate(row.startDate), dueDate, wallet: row.wallet, isSettled,
    isOverdue: !isSettled && dueDate !== null && dueDate < today,
    payments,
  };
}

/** Chưa trả xong đứng trước, hẹn trả sớm đứng trên (quá hạn vì thế lên đầu), không hẹn ngày đứng sau. Trả xong nằm cuối. */
function byUrgency(a: DebtDto, b: DebtDto) {
  if (a.isSettled !== b.isSettled) return a.isSettled ? 1 : -1;
  return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") || b.id - a.id;
}

export async function listDebts(owner: Owner): Promise<DebtList> {
  const today = todayIn(owner.timezone);
  const items = (await debtRepo.list(owner.id)).map((row) => toDto(row, today)).sort(byUrgency);
  const left = (direction: DebtDto["direction"]) => items.filter((d) => d.direction === direction).reduce((sum, d) => sum + d.remaining, 0);
  return { borrowed: left("borrowed"), lent: left("lent"), items };
}

async function getDebt(owner: Owner, id: number) {
  const row = await debtRepo.find(owner.id, id);
  if (!row) throw notFound("khoản nợ");
  return toDto(row, todayIn(owner.timezone));
}

/** keep: ví đang gắn sẵn, được giữ dù ví đã cất. */
async function assertWallet(userId: number, id: number | null, keep?: number | null) {
  if (id === null) return;
  const wallet = await walletRepo.find(userId, id);
  if (!wallet) throw badRequest("Ví không tồn tại", "walletId");
  if (wallet.isArchived && id !== keep) throw badRequest("Ví này đã cất, bạn chọn ví khác", "walletId");
}

function assertNotFuture(owner: Owner, date: string, field: string) {
  if (date > todayIn(owner.timezone)) throw badRequest("Chưa ghi được cho ngày sau hôm nay", field);
}

export async function createDebt(owner: Owner, input: DebtInput) {
  assertNotFuture(owner, input.startDate, "startDate");
  await assertWallet(owner.id, input.walletId);
  return debtRepo.create(owner.id, input);
}

export async function updateDebt(owner: Owner, id: number, input: DebtUpdate) {
  const current = await getDebt(owner, id);
  assertNotFuture(owner, input.startDate, "startDate");
  if (input.amount < current.paid) throw badRequest("Số tiền không được nhỏ hơn phần đã trả", "amount");
  if (current.payments.some((p) => p.date < input.startDate)) throw badRequest("Ngày vay phải trước các lần trả đã ghi", "startDate");
  await assertWallet(owner.id, input.walletId, current.wallet?.id);
  await debtRepo.update(owner.id, id, input);
}

/** Xóa khoản nợ thì các lần trả cũng mất, số dư các ví liên quan tính lại như chưa từng ghi. */
export async function removeDebt(userId: number, id: number) {
  const { count } = await debtRepo.remove(userId, id);
  if (!count) throw notFound("khoản nợ");
}

export async function addDebtPayment(owner: Owner, debtId: number, input: DebtPaymentInput) {
  const debt = await getDebt(owner, debtId);
  assertNotFuture(owner, input.date, "date");
  if (input.date < debt.startDate) throw badRequest("Ngày trả phải từ ngày vay trở đi", "date");
  if (input.amount > debt.remaining) throw badRequest("Số tiền trả lớn hơn số còn nợ", "amount");
  await assertWallet(owner.id, input.walletId);
  const result = await debtRepo.addPayment(owner.id, debtId, input);
  if (!result) throw notFound("khoản nợ");
  if (result === "over") throw badRequest("Số tiền trả lớn hơn số còn nợ", "amount");
  return result;
}

export async function removeDebtPayment(userId: number, debtId: number, id: number) {
  const { count } = await debtRepo.removePayment(userId, debtId, id);
  if (!count) throw notFound("lần trả");
}
