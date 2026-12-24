"use client";
import { useState } from "react";
import type { CategoryIconName } from "@/lib/category-icons";
import type { CategoryDto, TransactionType, WalletDto } from "@/lib/types";
import type { TransactionInput } from "@/server/modules/transactions/schema";

/** icon: hình riêng của khoản thu chi, rỗng là dùng hình của danh mục. */
export type Draft = { type: TransactionType; amount: number; date: string; note: string; walletId: number; toWalletId: number; categoryId: number; icon: string | null };

/** Giữ danh mục riêng cho từng loại, đổi qua lại giữa chi và thu không mất lựa chọn. */
export function useDraft(start: Draft, wallets: WalletDto[], categories: CategoryDto[]) {
  const [draft, setDraft] = useState(start);
  const set = (part: Partial<Draft>) => setDraft((current) => ({ ...current, ...part }));
  const other = (id: number) => wallets.find((w) => w.id !== id)?.id ?? 0;

  const setType = (type: TransactionType) => {
    const fits = categories.some((c) => c.id === draft.categoryId && c.type === type);
    set({ type, categoryId: fits ? draft.categoryId : (categories.find((c) => c.type === type && c.parentId === null)?.id ?? 0) });
  };
  /** Chọn trùng ví thì tự đổi ví còn lại. */
  const setWallet = (walletId: number) => set({ walletId, toWalletId: walletId === draft.toWalletId ? other(walletId) : draft.toWalletId });
  const setToWallet = (toWalletId: number) => set({ toWalletId, walletId: toWalletId === draft.walletId ? other(toWalletId) : draft.walletId });
  return { draft, set, setType, setWallet, setToWallet };
}

export function toInput({ type, amount, date, note, walletId, toWalletId, categoryId, icon }: Draft): TransactionInput {
  const base = { amount, date, note, walletId };
  return type === "transfer" ? { ...base, type, toWalletId } : { ...base, type, categoryId, icon: icon as CategoryIconName | null };
}
