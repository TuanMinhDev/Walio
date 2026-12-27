import type { Shortfall } from "@/lib/shortfall";
import type { TransactionDto, WalletDto } from "@/lib/types";
import type { Draft } from "./use-draft";

type Movement = Pick<Draft, "type" | "amount" | "walletId" | "toWalletId">;

/** Một giao dịch làm số dư từng ví thay đổi bao nhiêu. */
export function walletDelta({ type, amount, walletId, toWalletId }: Movement, id: number) {
  if (type === "income") return id === walletId ? amount : 0;
  if (id === walletId) return -amount;
  return type === "transfer" && id === toWalletId ? amount : 0;
}

/** Số dư trước và sau khi lưu của các ví liên quan. Khi sửa thì gỡ phần cũ trước. */
export function balanceChanges(draft: Draft, wallets: WalletDto[], original?: TransactionDto) {
  const old = original && { type: original.type, amount: original.amount, walletId: original.wallet.id, toWalletId: original.toWallet?.id ?? 0 };
  return wallets
    .map((w) => ({ id: w.id, name: w.name, before: w.balance, after: w.balance - (old ? walletDelta(old, w.id) : 0) + walletDelta(draft, w.id) }))
    .filter((w) => w.id === draft.walletId || (draft.type === "transfer" && w.id === draft.toWalletId) || w.before !== w.after);
}

/** Ví bị âm thêm nếu lưu: dùng cho dòng báo và hộp hỏi lại. */
export function shortfallsOf(draft: Draft, wallets: WalletDto[], original?: TransactionDto): Shortfall[] {
  return balanceChanges(draft, wallets, original)
    .filter((c) => c.after < 0 && c.after < c.before)
    .map((c) => ({ walletId: c.id, name: c.name, balance: c.before, need: c.before - c.after, after: c.after }));
}

/** Phần chi thêm của một ngân sách danh mục trong tháng của giao dịch. memberIds: danh mục chính và các danh mục phụ của nó. */
export function addedSpending(draft: Draft, memberIds: number[], original?: TransactionDto) {
  const month = draft.date.slice(0, 7);
  const sameBudget = !!original?.category && memberIds.includes(original.category.id);
  const already = original?.type === "expense" && sameBudget && original.date.startsWith(month) ? original.amount : 0;
  return draft.amount - already;
}
