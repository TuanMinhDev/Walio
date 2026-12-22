import { ArrowDownLeft, ArrowUpRight, Check, TriangleAlert } from "lucide-react";
import { Meter } from "@/components/ui/meter";
import { Tag, Tile } from "@/components/ui/tag";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { DebtDto } from "@/lib/types";
import { DEBT_TEXT } from "./use-debts";

/** Trạng thái luôn có chữ và biểu tượng, không chỉ dựa vào màu. */
export function DebtStatus({ debt }: { debt: DebtDto }) {
  if (debt.isSettled) return <Tag tone="good"><Check />Đã trả xong</Tag>;
  if (debt.isOverdue) return <Tag tone="danger"><TriangleAlert />Quá hạn {formatDate(debt.dueDate!)}</Tag>;
  return <span className="text-[14.5px] whitespace-nowrap text-mut">{debt.dueDate ? `Hẹn trả ${formatDate(debt.dueDate)}` : "Chưa hẹn ngày trả"}</span>;
}

export function DebtCard({ debt, onOpen }: { debt: DebtDto; onOpen: () => void }) {
  const borrowed = debt.direction === "borrowed";
  return (
    <button type="button" onClick={onOpen} aria-label={`Xem khoản nợ ${debt.person}`} className="-mx-2.5 flex w-[calc(100%+20px)] items-start gap-4 rounded-2xl p-2.5 text-left transition-colors hover:bg-soft">
      <Tile tone={borrowed ? "danger" : "good"}>{borrowed ? <ArrowDownLeft aria-hidden /> : <ArrowUpRight aria-hidden />}</Tile>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1"><b className="min-w-0 truncate">{debt.person}</b><b className="tabular">{debt.isSettled ? formatMoney(debt.amount) : `Còn ${formatMoney(debt.remaining)}`}</b></span>
        {debt.note && <small className="block truncate text-[14.5px] text-mut">{debt.note}</small>}
        <span className="mt-2 block"><Meter spent={debt.paid} limit={debt.amount} status="ok" label={`${DEBT_TEXT[debt.direction].paid} của khoản ${debt.person}`} /></span>
        <small className="tabular mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13.5px] text-mut"><span>{DEBT_TEXT[debt.direction].paid} {formatMoney(debt.paid)} trên {formatMoney(debt.amount)}</span><DebtStatus debt={debt} /></small>
      </span>
    </button>
  );
}
