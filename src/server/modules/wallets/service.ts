import type { WalletDto } from "@/lib/types";
import { conflict, notFound } from "@/server/http/errors";
import { walletRepo } from "./repo";
import type { WalletInput, WalletUpdate } from "./schema";

/**
 * Số dư = số dư đầu + thu - chi - chuyển đi + chuyển đến, cộng tiền nợ có gắn ví:
 * vay về và được trả thì cộng, cho vay và trả nợ thì trừ.
 */
export async function listWallets(userId: number): Promise<WalletDto[]> {
  const [wallets, { from, to }, debts] = await Promise.all([walletRepo.list(userId), walletRepo.movements(userId), walletRepo.debtFlows(userId)]);
  const delta = new Map<number, bigint>();
  const add = (id: number, amount: bigint) => delta.set(id, (delta.get(id) ?? 0n) + amount);
  for (const row of from) add(row.walletId, row.type === "income" ? (row._sum.amount ?? 0n) : -(row._sum.amount ?? 0n));
  for (const row of to) if (row.toWalletId) add(row.toWalletId, row._sum.amount ?? 0n);
  for (const row of debts.opened) if (row.walletId) add(row.walletId, row.direction === "borrowed" ? (row._sum.amount ?? 0n) : -(row._sum.amount ?? 0n));
  for (const row of debts.paidBack) if (row.walletId) add(row.walletId, -(row._sum.amount ?? 0n));
  for (const row of debts.collected) if (row.walletId) add(row.walletId, row._sum.amount ?? 0n);

  return wallets.map((w) => ({
    ...w,
    openingBalance: Number(w.openingBalance),
    balance: Number(w.openingBalance + (delta.get(w.id) ?? 0n)),
  }));
}

export async function createWallet(userId: number, input: WalletInput) {
  const { id } = await walletRepo.create(userId, input);
  return { id };
}

export async function updateWallet(userId: number, id: number, input: WalletUpdate) {
  const { count } = await walletRepo.update(userId, id, input);
  if (!count) throw notFound("ví");
}

/** Chỉ xóa được ví chưa có giao dịch, không gắn khoản nợ và không giữ tiền cho mục tiêu nào. Ví đã dùng thì cất đi để giữ lịch sử. */
export async function removeWallet(userId: number, id: number) {
  if (!(await walletRepo.find(userId, id))) throw notFound("ví");
  if (await walletRepo.countTransactions(userId, id)) {
    throw conflict("Ví đã có giao dịch nên không xóa được. Bạn có thể cất ví đi.");
  }
  if (await walletRepo.countDebtLinks(userId, id)) {
    throw conflict("Ví đang gắn với khoản nợ nên không xóa được. Bạn có thể cất ví đi.");
  }
  if (await walletRepo.countGoals(userId, id)) {
    throw conflict("Ví đang giữ tiền cho mục tiêu tiết kiệm nên không xóa được. Bạn có thể cất ví đi.");
  }
  await walletRepo.remove(userId, id);
}
