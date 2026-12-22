"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addMonths, formatMonth } from "@/lib/dates";

type Props = { month: string; max: string; onChange: (month: string) => void };

export function MonthSwitcher({ month, max, onChange }: Props) {
  const button = "grid h-11 w-10 place-items-center rounded-xl text-strong transition-colors hover:bg-tint disabled:text-field sm:w-11";
  return (
    <div className="flex items-center rounded-xl bg-white shadow-[0_4px_14px_-8px_#0f172a40] inset-ring-[1.5px] inset-ring-track">
      <button type="button" aria-label="Tháng trước" className={button} onClick={() => onChange(addMonths(month, -1))}><ChevronLeft className="size-5" /></button>
      <span aria-live="polite" className="min-w-[7.6em] text-center text-[14.5px] sm:min-w-[8.2em] sm:text-[15px] font-semibold">T{formatMonth(month).slice(1)}</span>
      <button type="button" aria-label="Tháng sau" className={button} disabled={month >= max} onClick={() => onChange(addMonths(month, 1))}><ChevronRight className="size-5" /></button>
    </div>
  );
}
