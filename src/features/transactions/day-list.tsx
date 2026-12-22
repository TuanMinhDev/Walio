"use client";
import { motion } from "motion/react";
import { TransactionRow } from "@/components/transaction-row";
import { useToday } from "@/components/user-provider";
import { formatDayTitle } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { DayTotals, TransactionDto } from "@/lib/types";

type Props = { items: TransactionDto[]; dayTotals: DayTotals; selectedId?: number; onSelect: (id: number) => void };

/** Mỗi ngày một thẻ: ô ngày bên trái, tổng thu chi của ngày bên phải. Tổng do máy chủ tính trên cả ngày, nên vẫn đúng khi trang bị cắt giữa ngày. */
export function DayList({ items, dayTotals, selectedId, onSelect }: Props) {
  const today = useToday();
  const days = Map.groupBy(items, (t) => t.date);
  return [...days].map(([date, list], index) => {
    const { income = 0, expense = 0 } = dayTotals[date] ?? {};
    const [name, dayMonth] = formatDayTitle(date, today).split(", ");
    return (
      <motion.section key={date} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 6) * 0.05, type: "spring", stiffness: 280, damping: 28 }}
        className="mb-4 px-3.5! pt-3.5! pb-1.5! md:mb-5 md:px-5!">
        <div className="flex items-center gap-3 pb-2">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tint leading-none text-strong">
            <b className="tabular text-[18px]">{date.slice(8)}</b><small className="-mt-2 text-[11px]">Th{Number(date.slice(5, 7))}</small>
          </span>
          <h2 className="min-w-0 flex-1 text-[16px]">
            {name}<span className="sr-only">, {dayMonth}</span>
            <small className="block text-[13px] font-normal text-mut">{list.length} giao dịch{date.slice(0, 4) !== today.slice(0, 4) && `, năm ${date.slice(0, 4)}`}</small>
          </h2>
          <span className="tabular grid justify-items-end gap-0.5 text-[13.5px] font-semibold whitespace-nowrap">
            {income > 0 && <span className="rounded-lg bg-good-bg px-2 py-0.5 text-good">+{formatMoney(income)}</span>}
            {expense > 0 && <span className="rounded-lg bg-[#fff0e4] px-2 py-0.5 text-expense">−{formatMoney(expense)}</span>}
          </span>
        </div>
        <ul className="divide-y divide-line/70">
          {list.map((t) => (
            <li key={t.id}>
              <motion.button type="button" aria-pressed={t.id === selectedId} onClick={() => onSelect(t.id)} whileTap={{ scale: 0.985 }} className="-mx-2 w-[calc(100%+16px)] rounded-2xl px-2 text-left transition-colors hover:bg-soft xl:aria-pressed:bg-tint">
                <TransactionRow transaction={t} />
              </motion.button>
            </li>
          ))}
        </ul>
      </motion.section>
    );
  });
}
