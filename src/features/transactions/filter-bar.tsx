"use client";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { CategoryOptions } from "@/components/category-options";
import { useToday } from "@/components/user-provider";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/cn";
import { addDays, addMonths, formatDate, monthOf, monthRange } from "@/lib/dates";
import { useCategories } from "../settings/use-categories";
import { useWallets } from "../wallets/use-wallets";
import type { Filters } from "./use-transactions";

const BOX = "h-12 w-full rounded-2xl border-[1.5px] border-line bg-white text-base text-ink transition-[border-color,box-shadow] focus:border-primary focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_14%,transparent)]";
const CHIP = "relative min-h-10 shrink-0 rounded-full px-4 text-[14.5px] font-medium whitespace-nowrap transition-colors";

type Range = Pick<Filters, "from" | "to">;

/** Các khoảng ngày bấm nhanh, tính từ hôm nay. */
function presets(today: string): [string, string, Range][] {
  const month = monthOf(today);
  return [
    ["all", "Mọi lúc", { from: "", to: "" }],
    ["today", "Hôm nay", { from: today, to: today }],
    ["week", "7 ngày", { from: addDays(today, -6), to: today }],
    ["month", "Tháng này", monthRange(month)],
    ["last", "Tháng trước", monthRange(addMonths(month, -1))],
  ];
}

function Pick({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-[14px] font-medium text-mut">
      {label}
      <span className="relative">
        <select value={value} onChange={(e) => onChange(e.target.value)} className={`${BOX} appearance-none truncate pr-9 pl-3.5 font-normal`}>{children}</select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-3.5 right-2.5 size-5 text-mut" />
      </span>
    </label>
  );
}

function DateBox({ label, value, min, max, onChange }: { label: string; value: string; min?: string; max?: string; onChange: (value: string) => void }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-[14px] font-medium text-mut">
      {label}
      <input type="date" value={value} min={min || undefined} max={max || undefined} onChange={(e) => onChange(e.target.value)} className={`${BOX} min-w-0 px-3.5 font-normal`} />
    </label>
  );
}

/** Tìm kiếm, loại giao dịch, khoảng ngày bấm nhanh; ngày tùy chọn, danh mục và ví nằm trong phần Lọc thêm. */
export function FilterBar({ value, onChange }: { value: Filters; onChange: (filters: Filters) => void }) {
  const set = (part: Partial<Filters>) => onChange({ ...value, ...part });
  const today = useToday();
  const { data: categories = [] } = useCategories();
  const { data: wallets = [] } = useWallets();
  const ranges = presets(today);
  const active = ranges.find(([, , r]) => r.from === value.from && r.to === value.to)?.[0] ?? "custom";
  const extra = [value.categoryId, value.walletId, active === "custom" ? "x" : ""].filter(Boolean).length;
  const [more, setMore] = useState(extra > 0);
  return (
    <div className="card grid grid-cols-[minmax(0,1fr)] gap-3 p-3.5! md:p-4!">
      <div className="flex min-w-0 flex-wrap gap-2.5">
        <span className="relative min-w-0 flex-1 basis-full sm:basis-64">
          <Search aria-hidden className="absolute top-3.5 left-3.5 size-5 text-mut" />
          <input type="search" aria-label="Tìm giao dịch" placeholder="Tìm nội dung, số tiền, danh mục" value={value.q} onChange={(e) => set({ q: e.target.value })} className={`${BOX} bg-soft pr-3.5 pl-11 placeholder:text-mut`} />
        </span>
        <Segmented label="Loại giao dịch" value={value.type} onChange={(type) => set({ type })} className="w-full min-w-0 overflow-x-auto sm:w-auto"
          options={[["all", "Tất cả"], ["expense", "Chi"], ["income", "Thu"], ["transfer", "Chuyển ví"]]} />
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <div role="group" aria-label="Khoảng ngày" className="no-scrollbar -mx-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-1 py-0.5">
          {ranges.map(([key, label, range]) => (
            <button key={key} type="button" aria-pressed={active === key} onClick={() => set(range)} className={cn(CHIP, active === key ? "text-white" : "bg-soft text-ink hover:bg-tint")}>
              {active === key && <motion.span layoutId="range-chip" transition={{ type: "spring", stiffness: 460, damping: 36 }} className="accent-bg absolute inset-0 rounded-full shadow-[0_8px_16px_-10px_var(--primary)]" />}
              <span className="relative">{label}</span>
            </button>
          ))}
          {active === "custom" && (
            <span className={cn(CHIP, "accent-bg inline-flex items-center text-white")}>
              {value.from ? formatDate(value.from) : "Từ đầu"} – {value.to ? formatDate(value.to) : "nay"}
            </span>
          )}
        </div>
        <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className={cn(CHIP, "inline-flex items-center gap-2 ring-1 ring-line", more ? "bg-tint text-strong" : "bg-white text-ink")}>
          <SlidersHorizontal aria-hidden className="size-[18px]" /><span className="hidden sm:inline">Lọc thêm</span>
          {extra > 0 && <span className="tabular grid size-5 place-items-center rounded-full bg-primary text-[12px] font-semibold text-white">{extra}</span>}
        </button>
      </div>
      <AnimatePresence initial={false}>
        {more && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 34 }} className="overflow-hidden">
            <div className="grid grid-cols-2 gap-3 pt-1 pb-0.5 lg:grid-cols-4">
              <DateBox label="Từ ngày" value={value.from} max={value.to || today} onChange={(from) => set({ from })} />
              <DateBox label="Đến ngày" value={value.to} min={value.from} max={today} onChange={(to) => set({ to })} />
              <Pick label="Danh mục" value={value.categoryId} onChange={(categoryId) => set({ categoryId })}>
                <option value="">Mọi danh mục</option>
                {(["expense", "income"] as const).map((type) => (
                  <optgroup key={type} label={type === "expense" ? "Khoản chi" : "Khoản thu"}>
                    <CategoryOptions categories={categories.filter((c) => c.type === type)} mode="indent" />
                  </optgroup>
                ))}
              </Pick>
              <Pick label="Ví" value={value.walletId} onChange={(walletId) => set({ walletId })}>
                <option value="">Mọi ví</option>
                {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Pick>
            </div>
            {extra > 0 && (
              <button type="button" onClick={() => set({ from: "", to: "", categoryId: "", walletId: "" })} className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-[14.5px] font-semibold text-primary hover:underline">
                <X aria-hidden className="size-4" />Bỏ các lọc thêm
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
