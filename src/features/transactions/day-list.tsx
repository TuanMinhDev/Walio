import { TransactionRow } from "@/components/transaction-row";
import { useToday } from "@/components/user-provider";
import { formatDayTitle } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { DayTotals, TransactionDto } from "@/lib/types";

type Props = { items: TransactionDto[]; dayTotals: DayTotals; selectedId?: number; onSelect: (id: number) => void };

/** Tổng của ngày do máy chủ tính trên cả ngày, nên vẫn đúng khi trang bị cắt giữa ngày. */
export function DayList({ items, dayTotals, selectedId, onSelect }: Props) {
  const today = useToday();
  const days = Map.groupBy(items, (t) => t.date);
  return [...days].map(([date, list]) => {
    const { income = 0, expense = 0 } = dayTotals[date] ?? {};
    const summary = [income && `Thu ${formatMoney(income)}`, expense && `Chi ${formatMoney(expense)}`].filter(Boolean).join(", ");
    return (
      <section key={date} className="animate-rise mb-4 pt-3.5! pb-2! lg:mb-5">
        <div className="flex items-center justify-between gap-3 pb-1.5 text-[14.5px]">
          <h2 className="flex items-center gap-2 text-[14.5px]"><i aria-hidden className="accent-bg size-2 rounded-full" />{formatDayTitle(date, today)}{date.slice(0, 4) !== today.slice(0, 4) && `/${date.slice(0, 4)}`}</h2>
          <span className="tabular text-right text-mut">{summary}</span>
        </div>
        <ul className="divide-y divide-line">
          {list.map((t) => (
            <li key={t.id}>
              <button type="button" aria-pressed={t.id === selectedId} onClick={() => onSelect(t.id)} className="-mx-2.5 w-[calc(100%+20px)] rounded-xl px-2.5 text-left transition-colors hover:bg-soft xl:aria-pressed:bg-tint">
                <TransactionRow transaction={t} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  });
}
