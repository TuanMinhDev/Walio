import Link from "next/link";
import { CategoryTile } from "@/components/category-icon";
import { Swatch } from "@/components/charts/tooltip";
import { addMonths } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import type { CategoryCompare, MonthReport } from "@/lib/types";

function change({ current, previous }: CategoryCompare) {
  if (!previous) return "Mới có";
  const percent = (current / previous - 1) * 100;
  if (Math.abs(percent) < 0.5) return "Không đổi";
  return `${percent > 0 ? "Tăng" : "Giảm"} ${formatPercent(Math.abs(percent))}`;
}

export function CategoryComparison({ report }: { report: MonthReport }) {
  const before = `tháng ${Number(addMonths(report.month, -1).slice(5))}`;
  const largest = Math.max(1, ...report.categories.flatMap((c) => [c.current, c.previous]));
  const grew = report.categories.filter((c) => c.previous > 0).sort((a, b) => b.current - b.previous - (a.current - a.previous))[0];
  const title = grew && grew.current > grew.previous ? `${grew.name} tăng nhiều nhất so với ${before}` : `Chi theo danh mục so với ${before}`;
  return (
    <section>
      <h2>{title}</h2>
      <p className="mt-2.5 flex gap-5 text-[14.5px]"><span className="flex items-center gap-2"><Swatch color="expense" />Tháng {Number(report.month.slice(5))}</span><span className="flex items-center gap-2"><Swatch color="previous" />T{before.slice(1)}</span></p>
      {!report.categories.length && <p className="mt-4 text-mut">Chưa có khoản chi nào trong hai tháng này.</p>}
      <ul className="mt-4 grid gap-4">
        {report.categories.map((c) => (
          <li key={c.categoryId}>
            <Link href={`/giao-dich?month=${report.month}&categoryId=${c.categoryId}`} className="group flex items-center gap-3.5">
              <CategoryTile icon={c.icon} />
              <span className="grid min-w-0 flex-1 gap-1.5">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[15.5px] font-medium group-hover:underline">{c.name}</span>
                  <span className="tabular text-[15.5px] font-semibold whitespace-nowrap">{formatMoney(c.current)}<small className="ml-2 text-[13.5px] font-normal text-mut">{change(c)}</small></span>
                </span>
                <span aria-hidden className="grid gap-1">
                  <i className="animate-grow h-2.5 origin-left rounded-full bg-expense" style={{ width: `${Math.max(1.5, (c.current / largest) * 100)}%` }} />
                  <i className="animate-grow h-2.5 origin-left rounded-full bg-previous/70 [animation-delay:90ms]" style={{ width: `${Math.max(1.5, (c.previous / largest) * 100)}%` }} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
