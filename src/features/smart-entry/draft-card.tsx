"use client";
import { Trash2 } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { CategoryOptions } from "@/components/category-options";
import { IconChoice } from "@/components/icon-picker";
import { ShortfallNote } from "@/components/shortfall";
import { Input, MoneyInput, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { suggestIcon } from "@/lib/category-icons";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { Shortfall } from "@/lib/shortfall";
import type { CategoryDto, SmartDraft, WalletDto } from "@/lib/types";
import { draftProblem, fallbackCategory } from "./drafts";

type Props = {
  draft: SmartDraft;
  index: number;
  wallets: WalletDto[];
  categories: CategoryDto[];
  today: string;
  /** Hiện lỗi sau khi người dùng đã bấm lưu. */
  showErrors: boolean;
  onChange: (patch: Partial<SmartDraft>) => void;
  onRemove?: () => void;
  noteLabel?: string;
  /** Ví của khoản này không đủ tiền: hiện dòng báo vàng dưới ô ví. */
  shortfall?: Shortfall;
};

const TYPES = [["expense", "Khoản chi"], ["income", "Khoản thu"]] as const;

/** Một bản nháp sửa được: tên, chi hay thu, số tiền, danh mục, ví (kèm số dư), ngày. */
export function DraftCard({ draft, index, wallets, categories, today, showErrors, onChange, onRemove, noteLabel = "Nội dung", shortfall }: Props) {
  const problem = showErrors ? draftProblem(draft) : null;
  const categoryIcon = categories.find((c) => c.id === draft.categoryId)?.icon ?? "tag";
  // Đã tự chọn hình thì giữ, không đổi theo ghi chú nữa.
  const [picked, setPicked] = useState(false);
  return (
    <div style={{ "--i": index } as CSSProperties}
      className={cn("stagger grid animate-rise gap-3.5 rounded-[22px] bg-white p-4 ring-1 ring-line shadow-[0_8px_24px_-18px_#0f172a40]", shortfall && "ring-2 ring-warn-fill/60", problem && "ring-2 ring-danger/60")}>
      <div className="flex items-end gap-3">
        <IconChoice icon={draft.icon} fallback={categoryIcon} onChange={(icon) => { setPicked(true); onChange({ icon }); }} />
        <div className="min-w-0 flex-1">
          <Input label={noteLabel} value={draft.note} maxLength={255} placeholder="Ví dụ: Ăn trưa"
            onChange={(e) => onChange({ note: e.target.value, ...(picked ? {} : { icon: suggestIcon(e.target.value) }) })} />
        </div>
        {onRemove && (
          <button type="button" aria-label={`Bỏ khoản ${draft.note || index + 1}`} onClick={onRemove}
            className="mb-0.5 grid size-11 shrink-0 place-items-center rounded-xl text-mut hover:bg-danger-bg hover:text-danger">
            <Trash2 className="size-5" />
          </button>
        )}
      </div>
      <Segmented label="Loại" value={draft.type} options={TYPES}
        onChange={(type) => type !== draft.type && onChange({ type, categoryId: fallbackCategory(categories, type) })} />
      <div className="grid grid-cols-2 gap-3">
        <MoneyInput label="Số tiền" value={draft.amount} onValue={(amount) => onChange({ amount })} error={problem === "Nhập số tiền" ? problem : undefined} />
        <Select label="Danh mục" value={draft.categoryId ?? ""} onChange={(e) => onChange({ categoryId: Number(e.target.value) || null })}
          error={problem === "Chọn danh mục" ? problem : undefined}>
          <option value="" disabled>Chọn</option>
          <CategoryOptions categories={categories.filter((c) => c.type === draft.type)} />
        </Select>
        <Select label="Ví" value={draft.walletId ?? ""} onChange={(e) => onChange({ walletId: Number(e.target.value) || null })}
          error={problem === "Chọn ví" ? problem : undefined}>
          <option value="" disabled>Chọn</option>
          {wallets.map((w) => <option key={w.id} value={w.id}>{w.name} · {formatMoney(w.balance)}</option>)}
        </Select>
        <Input label="Ngày" type="date" value={draft.date} max={today} min="2000-01-01" onChange={(e) => e.target.value && onChange({ date: e.target.value })} />
      </div>
      {shortfall && <ShortfallNote shortfall={shortfall} />}
    </div>
  );
}
