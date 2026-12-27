import { formatMoney } from "./money";
import type { WalletDto } from "./types";

/** Tiền ra khỏi một ví trong lần lưu này. Số âm là tiền trả lại ví, ví dụ khoản cũ đang sửa được gỡ ra trước. */
export type Outflow = { walletId: number | null | undefined; amount: number };
/** Ví bị âm thêm nếu lưu: đang còn bao nhiêu, lần này cần bao nhiêu, lưu xong còn bao nhiêu (âm). */
export type Shortfall = { walletId: number; name: string; balance: number; need: number; after: number };

/**
 * Các ví không đủ tiền cho lần lưu này. Cộng dồn mọi khoản cùng ví, so với số dư hiện tại.
 * Chỉ báo khi lần lưu làm ví âm thêm: ví đang âm mà lần này trả bớt lại thì không báo.
 */
export function findShortfalls(outflows: Outflow[], wallets: Pick<WalletDto, "id" | "name" | "balance">[]): Shortfall[] {
  const need = new Map<number, number>();
  for (const { walletId, amount } of outflows) if (walletId) need.set(walletId, (need.get(walletId) ?? 0) + amount);
  return wallets.flatMap((w) => {
    const n = need.get(w.id) ?? 0;
    const after = w.balance - n;
    return n > 0 && after < 0 ? [{ walletId: w.id, name: w.name, balance: w.balance, need: n, after }] : [];
  });
}

/** Một dòng báo ngắn, ví dụ "MoMo chỉ còn 110.000đ, thiếu 130.000đ". */
export function shortfallText({ name, balance, after }: Shortfall) {
  return balance > 0 ? `${name} chỉ còn ${formatMoney(balance)}, thiếu ${formatMoney(-after)}` : `${name} không còn tiền, lưu thì ví âm ${formatMoney(-after)}`;
}
