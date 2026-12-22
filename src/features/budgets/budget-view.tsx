import Link from "next/link";
import { CategoryTile } from "@/components/category-icon";
import { Columns } from "@/components/page";
import { BudgetTag, Meter } from "@/components/ui/meter";
import { formatMoney, formatPercent } from "@/lib/money";
import type { BudgetMonth } from "@/lib/types";
import { limitedItems, type LimitedItem } from "../overview/budget-summary";

export function BudgetView({ budget }: { budget: BudgetMonth }) {
  const { spent, limit, status, month } = budget;
  const link = (categoryId: number) => `/giao-dich?month=${month}&categoryId=${categoryId}`;
  const free = budget.items.filter((i) => !i.limit && i.spent > 0).sort((a, b) => b.spent - a.spent);
  const running = budget.daysPassed > 0 && budget.daysLeft > 0;
  const passed = (budget.daysPassed / budget.daysInMonth) * 100;
  return (
    <>
      <section className="grid items-center gap-x-10 gap-y-5 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div>
          <p className="bg-[linear-gradient(135deg,var(--primary),var(--accent-2))] bg-clip-text text-[44px] leading-tight font-semibold tracking-tight text-transparent lg:text-[52px]">{formatPercent((spent / limit) * 100)}</p>
          <p>Đã chi <b>{formatMoney(spent)}</b> trên {formatMoney(limit)}</p>
        </div>
        <div className="relative pb-8 lg:mt-8">
          <Meter spent={spent} limit={limit} status={status!} label="Đã dùng ngân sách cả tháng" big />
          {running && (
            <span className="absolute -top-1.5 -translate-x-full border-r-2 border-ink pt-8 pr-2 text-sm whitespace-nowrap text-mut" style={{ left: `max(${passed}%, 11em)` }}>Hôm nay: hết {formatPercent(passed)} tháng</span>
          )}
        </div>
      </section>
      <Columns>
        <section>
          <h2>Theo danh mục</h2>
          <ul className="mt-3 grid gap-2">{limitedItems(budget).map((item) => <li key={item.categoryId}><ItemRow item={item} href={link(item.categoryId)} /></li>)}</ul>
        </section>
        <section>
          <h2>Chưa đặt hạn mức</h2>
          {!free.length && <p className="mt-3 text-mut">Mọi khoản chi tháng này đều nằm trong danh mục có hạn mức.</p>}
          <ul className="mt-2 divide-y divide-line">
            {free.map((item) => (
              <li key={item.categoryId}><Link href={link(item.categoryId)} className="-mx-2.5 flex items-center gap-3.5 rounded-xl px-2.5 py-[11px] transition-colors hover:bg-soft"><CategoryTile icon={item.icon} /><span className="min-w-0 flex-1">{item.name}</span><b className="tabular">{formatMoney(item.spent)}</b></Link></li>
            ))}
          </ul>
        </section>
      </Columns>
    </>
  );
}

function ItemRow({ item, href }: { item: LimitedItem; href: string }) {
  return (
    <Link href={href} className="-mx-2.5 flex items-center gap-4 rounded-2xl p-2.5 transition-colors hover:bg-soft">
      <CategoryTile icon={item.icon} />
      <span className="min-w-0 flex-1">
        <span className="mb-2 flex min-h-[26px] items-center justify-between gap-2.5"><b>{item.name}</b><BudgetTag {...item} /></span>
        <Meter {...item} label={`Đã dùng ngân sách ${item.name.toLowerCase()}`} />
        <small className="tabular mt-1.5 flex justify-between text-[13.5px] text-mut"><span>{formatMoney(item.spent)} trên {formatMoney(item.limit)}</span><span>{formatPercent((item.spent / item.limit) * 100)}</span></small>
      </span>
    </Link>
  );
}
