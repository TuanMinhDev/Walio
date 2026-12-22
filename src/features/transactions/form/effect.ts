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

/** Phần chi thêm của một danh mục trong tháng của giao dịch. */
export function addedSpending(draft: Draft, original?: TransactionDto) {
  const month = draft.date.slice(0, 7);
  const already = original?.type === "expense" && original.category?.id === draft.categoryId && original.date.startsWith(month) ? original.amount : 0;
  return draft.amount - already;
}
