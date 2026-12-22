import { Check, TriangleAlert } from "lucide-react";
import type { BudgetStatus } from "@/lib/budget-status";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import { Tag } from "./tag";

const TRACK: Record<BudgetStatus, string> = { ok: "bg-track", full: "bg-track", near: "bg-[#f8e3ae]", over: "bg-[#f0c9c0]" };
const FILL: Record<BudgetStatus, string> = { ok: "bg-primary", full: "bg-primary", near: "bg-warn-fill", over: "bg-danger" };

type Usage = { spent: number; limit: number; status: BudgetStatus };

export function Meter({ spent, limit, status, label, big }: Usage & { label: string; big?: boolean }) {
  const percent = Math.round((spent / limit) * 100);
  return (
    <span role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, percent)} aria-valuetext={`${percent}%`}
      className={cn("block overflow-hidden rounded-full", big ? "h-[18px]" : "h-2.5", TRACK[status])}>
      <span className={cn("block h-full rounded-full", FILL[status])} style={{ width: `${Math.min(100, (spent / limit) * 100)}%` }} />
    </span>
  );
}

/** Trạng thái luôn có chữ và biểu tượng, không chỉ dựa vào màu. */
export function BudgetTag({ spent, limit, status }: Usage) {
  if (status === "over") return <Tag tone="danger"><TriangleAlert />Vượt {formatMoney(spent - limit)}</Tag>;
  if (status === "full") return <Tag tone="mut"><Check />Đã dùng đủ</Tag>;
  if (status === "near") return <Tag tone="warn"><TriangleAlert />Còn {formatMoney(limit - spent)}</Tag>;
  return <span className="text-[14.5px] text-mut">Còn {formatMoney(limit - spent)}</span>;
}
