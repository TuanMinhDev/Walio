import { ChevronRight, CircleAlert, CircleCheck, Target, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Tile } from "@/components/ui/tag";
import { formatMoney, formatPercent } from "@/lib/money";
import type { BudgetMonth } from "@/lib/types";

function Row({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <li>
      <Link href="/ngan-sach" className="group -mx-2.5 flex items-center gap-3.5 rounded-2xl px-2.5 py-3 transition-colors hover:bg-soft">
        {icon}
        <span className="min-w-0 flex-1"><b className="block leading-snug">{title}</b><small className="block text-[13.5px] text-mut">{text}</small></span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-mut transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}

/** Vượt trước, sắp hết sau. Danh sách rỗng thì nói rõ là đang ổn. */
export function Attention({ budget }: { budget: BudgetMonth }) {
  const total = { name: "Cả tháng", spent: budget.spent, limit: budget.limit, status: budget.status };
  const watched = [...budget.items, ...(budget.limit ? [total] : [])];
  const over = watched.filter((i) => i.status === "over");
  const near = watched.filter((i) => i.status === "near");
  return (
    <section>
      <h2>Cần chú ý</h2>
      <ul className="mt-2 grid gap-0.5">
        {over.map((i) => (
          <Row key={i.name} icon={<Tile tone="danger"><CircleAlert aria-hidden /></Tile>} title={`${i.name} đã vượt ngân sách`}
            text={`Chi ${formatMoney(i.spent)} trên ${formatMoney(i.limit!)}, vượt ${formatMoney(i.spent - i.limit!)}`} />
        ))}
        {near.map((i) => (
          <Row key={i.name} icon={<Tile tone="warn"><TriangleAlert aria-hidden /></Tile>} title={`${i.name} đã dùng ${formatPercent((i.spent / i.limit!) * 100)}`}
            text={`Còn ${formatMoney(i.limit! - i.spent)}${budget.daysLeft ? ` cho ${budget.daysLeft} ngày tới` : ""}`} />
        ))}
        {!budget.limit && <Row icon={<Tile><Target aria-hidden /></Tile>} title="Chưa đặt ngân sách tháng này" text="Đặt hạn mức để được báo khi sắp chi quá" />}
        {budget.limit > 0 && !over.length && !near.length && (
          <Row icon={<Tile tone="good"><CircleCheck aria-hidden /></Tile>} title="Mọi danh mục còn trong ngân sách" text={`Còn ${formatMoney(budget.limit - budget.spent)} cho cả tháng`} />
        )}
      </ul>
    </section>
  );
}
