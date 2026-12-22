import { CumulativeChart } from "@/components/charts/cumulative-chart";
import { Swatch } from "@/components/charts/tooltip";
import { addMonths, daysInMonth } from "@/lib/dates";
import { formatCompact, formatPercent, moneyUnit } from "@/lib/money";
import type { Overview } from "@/lib/types";

/** So tới cùng ngày của tháng trước, trừ khi đã chi hơn cả tháng trước. */
function headline({ expense, previousExpense, cumulative }: Overview, now: string, before: string) {
  const day = cumulative.current.length;
  if (!previousExpense) return { title: `Tiền chi trong ${now.toLowerCase()}`, note: "" };
  const change = (base: number) => formatPercent(Math.abs(expense / base - 1) * 100);
  if (expense > previousExpense) {
    return { title: `Mới ${day} ngày đã chi hơn cả ${before.toLowerCase()}`, note: ` Tăng ${change(previousExpense)} so với cả ${before.toLowerCase()}.` };
  }
  const sameDay = cumulative.previous[Math.min(day, cumulative.previous.length) - 1] ?? 0;
  if (!sameDay || sameDay === expense) return { title: `${now} chi ngang ${before.toLowerCase()}`, note: "" };
  const more = expense > sameDay;
  return { title: `${now} đang chi ${more ? "nhiều" : "ít"} hơn ${before.toLowerCase()}`, note: ` ${more ? "Tăng" : "Giảm"} ${change(sameDay)} so với cùng ngày.` };
}

export function SpendingTrend({ data }: { data: Overview }) {
  const name = (month: string) => `Tháng ${Number(month.slice(5))}`;
  const now = name(data.month);
  const before = name(addMonths(data.month, -1));
  const unit = moneyUnit(Math.max(data.expense, data.previousExpense, data.budget.limit));
  const { title, note } = headline(data, now, before);
  return (
    <section>
      <h2>{title}</h2>
      <p className="mt-1 text-[14.5px] text-mut">Tiền chi cộng dồn theo ngày, {unit.name.toLowerCase()}.{note}</p>
      <ul className="mt-3 mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[14.5px]">
        <li className="flex items-center gap-2"><Swatch color="expense" />{now}: <b>{formatCompact(data.expense)}</b></li>
        {data.previousExpense > 0 && <li className="flex items-center gap-2"><Swatch color="previous" />{before}: {formatCompact(data.previousExpense)}</li>}
        {data.budget.limit > 0 && <li className="flex items-center gap-2"><i aria-hidden className="w-4 border-t-2 border-dashed border-mut" />Ngân sách: {formatCompact(data.budget.limit)}</li>}
      </ul>
      <CumulativeChart {...data.cumulative} currentName={now} previousName={before} budget={data.budget.limit} unit={unit} days={daysInMonth(data.month)} />
    </section>
  );
}
