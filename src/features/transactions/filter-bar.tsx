"use client";
import { ChevronDown, Search } from "lucide-react";
import type { ReactNode } from "react";
import { useToday } from "@/components/user-provider";
import { Segmented } from "@/components/ui/segmented";
import { addMonths, formatMonth, monthOf } from "@/lib/dates";
import { useCategories } from "../settings/use-categories";
import { useWallets } from "../wallets/use-wallets";
import type { Filters } from "./use-transactions";

const MONTHS_BACK = 24;
const BOX = "h-12 w-full rounded-xl border-[1.5px] border-line bg-white text-base text-ink shadow-[0_4px_14px_-10px_#0f172a40] transition-[border-color,box-shadow] focus:border-primary focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_14%,transparent)]";

type PickProps = { label: string; value: string; onChange: (value: string) => void; children: ReactNode };
function Pick({ label, value, onChange, children }: PickProps) {
  return (
    <span className="relative min-w-0 flex-1 basis-[calc(50%-6px)] sm:basis-40 sm:last:flex-1">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={`${BOX} appearance-none truncate pr-9 pl-3.5`}>{children}</select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-3.5 right-2.5 size-5 text-mut" />
    </span>
  );
}

export function FilterBar({ value, onChange }: { value: Filters; onChange: (filters: Filters) => void }) {
  const set = (part: Partial<Filters>) => onChange({ ...value, ...part });
  const thisMonth = monthOf(useToday());
  const { data: categories = [] } = useCategories();
  const { data: wallets = [] } = useWallets();
  const months = Array.from({ length: MONTHS_BACK }, (_, i) => addMonths(thisMonth, -i));
  if (value.month && !months.includes(value.month)) months.push(value.month);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-3">
        <span className="relative min-w-0 flex-1 basis-full sm:basis-64">
          <Search aria-hidden className="absolute top-3.5 left-3.5 size-5 text-mut" />
          <input type="search" aria-label="Tìm giao dịch" placeholder="Tìm nội dung, số tiền, danh mục" value={value.q} onChange={(e) => set({ q: e.target.value })} className={`${BOX} pr-3.5 pl-11 placeholder:text-[#7d8c8f]`} />
        </span>
        <Segmented label="Loại giao dịch" value={value.type} onChange={(type) => set({ type })} className="w-full sm:w-auto"
          options={[["all", "Tất cả"], ["expense", "Chi"], ["income", "Thu"], ["transfer", "Chuyển ví"]]} />
      </div>
      <div className="flex flex-wrap gap-3">
        <Pick label="Tháng" value={value.month} onChange={(month) => set({ month })}>
          <option value="">Mọi tháng</option>
          {months.map((m) => <option key={m} value={m}>T{formatMonth(m).slice(1)}</option>)}
        </Pick>
        <Pick label="Danh mục" value={value.categoryId} onChange={(categoryId) => set({ categoryId })}>
          <option value="">Mọi danh mục</option>
          {(["expense", "income"] as const).map((type) => (
            <optgroup key={type} label={type === "expense" ? "Khoản chi" : "Khoản thu"}>
              {categories.filter((c) => c.type === type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
          ))}
        </Pick>
        <Pick label="Ví" value={value.walletId} onChange={(walletId) => set({ walletId })}>
          <option value="">Mọi ví</option>
          {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </Pick>
      </div>
    </div>
  );
}
