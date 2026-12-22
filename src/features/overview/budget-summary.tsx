import { CategoryTile } from "@/components/category-icon";
import { SectionHead } from "@/components/page";
import { TextLink } from "@/components/ui/button";
import { BudgetTag, Meter } from "@/components/ui/meter";
import type { BudgetItem, BudgetMonth } from "@/lib/types";

const SHOWN = 5;
export type LimitedItem = BudgetItem & { limit: number; status: NonNullable<BudgetItem["status"]> };

/** Danh mục có hạn mức, dùng nhiều đứng trước. */
export const limitedItems = (budget: BudgetMonth) =>
  budget.items
    .filter((i): i is LimitedItem => i.limit !== null && i.status !== null)
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit);

export function BudgetSummary({ budget }: { budget: BudgetMonth }) {
  const items = limitedItems(budget).slice(0, SHOWN);
  return (
    <section>
      <SectionHead title="Ngân sách theo danh mục"><TextLink href="/ngan-sach">{items.length ? "Chi tiết" : "Đặt ngân sách"}</TextLink></SectionHead>
      {!items.length && <p className="mt-3 text-mut">Chưa có danh mục nào đặt hạn mức.</p>}
      <ul className="mt-4 grid gap-[18px]">
        {items.map((item) => (
          <li key={item.categoryId} className="flex items-center gap-3.5">
            <CategoryTile icon={item.icon} />
            <span className="min-w-0 flex-1">
              <span className="mb-2 flex min-h-[26px] items-center justify-between gap-2.5"><b className="truncate">{item.name}</b><BudgetTag {...item} /></span>
              <Meter {...item} label={`Đã dùng ngân sách ${item.name.toLowerCase()}`} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
