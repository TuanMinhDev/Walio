import type { GoalEntryKind, TransactionType } from "@/lib/types";

type Move = { type: TransactionType; walletId: number; toWalletId: number | null };

/**
 * Giao dịch gắn mục tiêu là gì, xét theo ví giữ tiền của mục tiêu: chuyển vào ví đó là góp, chuyển ra là rút,
 * khoản chi là đã mua. Không khớp (ví dụ đã sửa sang hai ví khác) thì không tính.
 */
export function entryKind(goalWalletId: number | null, move: Move): GoalEntryKind | null {
  if (move.type === "expense") return "purchase";
  if (goalWalletId === null || move.type !== "transfer") return null;
  if (move.toWalletId === goalWalletId) return "deposit";
  if (move.walletId === goalWalletId) return "withdraw";
  return null;
}

/** Số mục tiêu đang có (số có sẵn + góp − rút) và đã mua chưa. */
export function tally(start: bigint, goalWalletId: number | null, moves: (Move & { amount: bigint })[]) {
  let saved = start;
  let purchased = false;
  for (const move of moves) {
    const kind = entryKind(goalWalletId, move);
    if (kind === "deposit") saved += move.amount;
    else if (kind === "withdraw") saved -= move.amount;
    else if (kind === "purchase") purchased = true;
  }
  return { saved, purchased };
}
