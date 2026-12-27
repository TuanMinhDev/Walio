"use client";
import { useState } from "react";
import { IconChoice } from "@/components/icon-picker";
import { useShortfallGuard } from "@/components/shortfall";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { useToday } from "@/components/user-provider";
import { suggestIcon } from "@/lib/category-icons";
import type { CategoryDto, TransactionDto, WalletDto } from "@/lib/types";
import type { TransactionInput } from "@/server/modules/transactions/schema";
import { AmountInput } from "./amount-input";
import { CategoryPicker } from "./category-picker";
import { shortfallsOf } from "./effect";
import { EffectPanel } from "./effect-panel";
import { toInput, useDraft, type Draft } from "./use-draft";

type Props = {
  start: Draft;
  original?: TransactionDto;
  wallets: WalletDto[];
  categories: CategoryDto[];
  pending: boolean;
  errorOf: (field: string) => string | undefined;
  onSubmit: (input: TransactionInput) => void;
};

export function TransactionForm({ start, original, wallets, categories, pending, errorOf, onSubmit }: Props) {
  const today = useToday();
  const { draft, set, setType, setWallet, setToWallet } = useDraft(start, wallets, categories);
  const isTransfer = draft.type === "transfer";
  const categoryIcon = categories.find((c) => c.id === draft.categoryId)?.icon ?? "tag";
  // Hình tự đổi theo ghi chú cho tới khi người dùng tự chọn. Sửa khoản cũ có hình tự chọn thì giữ nguyên.
  const [autoIcon, setAutoIcon] = useState(() => !start.icon || start.icon === suggestIcon(start.note));
  const options = (exclude?: number) => wallets.filter((w) => w.id !== exclude).map((w) => <option key={w.id} value={w.id}>{w.name}{w.isArchived ? " (đã cất)" : ""}</option>);
  const canTransfer = wallets.length > 1;
  // Ví không đủ tiền thì hỏi lại một lần trước khi lưu, vẫn cho lưu.
  const shortGuard = useShortfallGuard();
  return (
    <form
      noValidate
      data-plain
      className="grid items-start gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
      onSubmit={(event) => {
        event.preventDefault();
        shortGuard.guard(shortfallsOf(draft, wallets, original), () => onSubmit(toInput(draft)));
      }}
    >
      <div className="card grid min-w-0 gap-5">
        <Segmented label="Loại giao dịch" value={draft.type} onChange={setType} className="sm:justify-self-start"
          options={canTransfer ? [["expense", "Khoản chi"], ["income", "Khoản thu"], ["transfer", "Chuyển ví"]] : [["expense", "Khoản chi"], ["income", "Khoản thu"]]} />
        <AmountInput value={draft.amount} onValue={(amount) => set({ amount })} error={errorOf("amount")} />
        {!isTransfer && <CategoryPicker categories={categories.filter((c) => c.type === draft.type)} value={draft.categoryId} onChange={(categoryId) => set({ categoryId })} error={errorOf("categoryId")} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label={isTransfer ? "Từ ví" : "Ví"} value={draft.walletId} onChange={(e) => setWallet(Number(e.target.value))} error={errorOf("walletId")}>{options()}</Select>
          {isTransfer && <Select label="Sang ví" value={draft.toWalletId} onChange={(e) => setToWallet(Number(e.target.value))} error={errorOf("toWalletId")}>{options()}</Select>}
          <Input label="Ngày" type="date" value={draft.date} max={today} onChange={(e) => set({ date: e.target.value })} error={errorOf("date")} />
        </div>
        <div className="flex items-end gap-3">
          {!isTransfer && <IconChoice icon={draft.icon} fallback={categoryIcon} onChange={(icon) => { setAutoIcon(false); set({ icon }); }} />}
          <div className="min-w-0 flex-1">
            <Input label="Ghi chú" value={draft.note} maxLength={255} autoComplete="off" placeholder="Ví dụ: cơm trưa với đồng nghiệp"
              onChange={(e) => set({ note: e.target.value, ...(autoIcon ? { icon: suggestIcon(e.target.value) } : {}) })} error={errorOf("note") ?? errorOf("icon")} />
          </div>
        </div>
      </div>
      <aside className="card grid min-w-0 gap-4 xl:sticky xl:top-6">
        <EffectPanel draft={draft} original={original} wallets={wallets} />
        <Button type="submit" disabled={pending || !draft.amount}>{pending ? "Đang lưu…" : original ? "Lưu thay đổi" : "Lưu giao dịch"}</Button>
      </aside>
      {shortGuard.dialog}
    </form>
  );
}
