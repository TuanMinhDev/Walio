import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CategoryTile } from "@/components/category-icon";
import { Swatch } from "@/components/charts/tooltip";
import { addMonths } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import type { CategoryAmount, CategoryCompare, MonthReport } from "@/lib/types";

function change({ current, previous }: CategoryAmount) {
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
            {c.children.length > 0 && <SubBreakdown parent={c} month={report.month} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Nút "Chia theo danh mục phụ" dưới một danh mục chính, mở ra từng danh mục phụ với thanh so với tổng của danh mục chính. */
function SubBreakdown({ parent, month }: { parent: CategoryCompare; month: string }) {
  const [open, setOpen] = useState(false);
  const total = Math.max(1, parent.current);
  return (
    <div className="mt-1.5 pl-[58px]">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex min-h-9 items-center gap-1 text-[14px] font-medium text-strong hover:underline">
        {open ? "Ẩn chia nhỏ" : `Chia theo ${parent.children.length} danh mục phụ`}
        <ChevronDown aria-hidden className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="mt-1 grid gap-2.5">
          {parent.children.map((sub) => {
            const row = (
              <>
                <CategoryTile icon={sub.icon} small />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="flex items-baseline justify-between gap-3 text-[14.5px]">
                    <span className="truncate group-hover:underline">{sub.name}</span>
                    <span className="tabular font-semibold whitespace-nowrap">{formatMoney(sub.current)}</span>
                  </span>
                  <i aria-hidden className="h-1.5 origin-left rounded-full bg-expense/60" style={{ width: `${Math.max(1.5, (sub.current / total) * 100)}%` }} />
                </span>
              </>
            );
            // Dòng "(chung)" là phần ghi thẳng vào danh mục chính: lọc theo danh mục chính sẽ ra cả danh mục phụ, nên không gắn link.
            return (
              <li key={sub.name}>
                {sub.categoryId === parent.categoryId
                  ? <span className="flex items-center gap-2.5">{row}</span>
                  : <Link href={`/giao-dich?month=${month}&categoryId=${sub.categoryId}`} className="group flex items-center gap-2.5">{row}</Link>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
