import { transactionTitle } from "@/components/transaction-row";
import { formatMoney } from "@/lib/money";
import type { MonthReport } from "@/lib/types";

export function MonthSummary({ report: r }: { report: MonthReport }) {
  const rows = [
    ["Tổng thu", formatMoney(r.income)],
    ["Tổng chi", formatMoney(r.expense)],
    ["Còn lại", formatMoney(r.income - r.expense)],
    ["Chi trung bình mỗi ngày", formatMoney(r.averagePerDay)],
    ["Khoản chi lớn nhất", r.largest ? `${transactionTitle(r.largest)}, ${formatMoney(r.largest.amount)}` : "Chưa có"],
  ];
  return (
    <section>
      <h2>Tóm tắt tháng {Number(r.month.slice(5))}</h2>
      <dl className="mt-2.5">
        {rows.map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-t border-line py-2.5 text-[15px]"><dt className="text-mut">{label}</dt><dd className="tabular min-w-0 text-right font-medium wrap-anywhere">{value}</dd></div>)}
      </dl>
    </section>
  );
}
