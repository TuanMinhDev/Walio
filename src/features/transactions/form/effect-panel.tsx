"use client";
import { Info, TriangleAlert } from "lucide-react";
import { useToday } from "@/components/user-provider";
import { Meter } from "@/components/ui/meter";
import { budgetStatus } from "@/lib/budget-status";
import { monthOf } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import type { TransactionDto, WalletDto } from "@/lib/types";
import { useBudget } from "../../budgets/use-budget";
import { addedSpending, balanceChanges } from "./effect";
import type { Draft } from "./use-draft";

type Props = { draft: Draft; wallets: WalletDto[]; original?: TransactionDto };

/** Cho thấy số dư và ngân sách sẽ thế nào trước khi bấm lưu. */
export function EffectPanel({ draft, wallets, original }: Props) {
  const changes = balanceChanges(draft, wallets, original);
  const short = changes.filter((c) => c.after < 0 && c.after < c.before);
  return (
    <>
      <h2>Sau khi lưu</h2>
      <dl aria-live="polite">
        {changes.map((c) => (
          <div key={c.id} className="flex flex-wrap justify-between gap-x-3.5 border-t border-line py-2.5 text-[15px]">
            <dt className="text-mut">{c.name}</dt>
            <dd className="tabular font-semibold">{formatMoney(c.before)} → {formatMoney(c.after)}</dd>
          </div>
        ))}
      </dl>
      {draft.type === "transfer" && <p className="flex gap-2 text-[14.5px] text-mut"><Info aria-hidden className="mt-0.5 size-[18px] shrink-0" />Chuyển giữa các ví không tính vào thu hoặc chi.</p>}
      {draft.type === "expense" && <BudgetEffect draft={draft} original={original} />}
      {short.map((c) => <p key={c.id} className="flex gap-2 text-[14.5px] text-danger"><TriangleAlert aria-hidden className="mt-0.5 size-[18px] shrink-0" />{c.name} không đủ số dư. Bạn vẫn lưu được.</p>)}
    </>
  );
}

function BudgetEffect({ draft, original }: Omit<Props, "wallets">) {
  const today = useToday();
  const month = monthOf(draft.date || today);
  const { data: budget } = useBudget(month);
  const item = budget?.month === month ? budget.items.find((i) => i.memberIds.includes(draft.categoryId)) : undefined;
  if (!item) return null;
  if (!item.limit) return <p className="text-[14.5px] text-mut">Danh mục {item.name.toLowerCase()} chưa đặt ngân sách.</p>;
  const spent = item.spent + addedSpending(draft, item.memberIds, original);
  const { limit } = item;
  return (
    <div>
      <div className="mb-2 flex justify-between gap-3"><b>Ngân sách {item.name.toLowerCase()}</b><span className="text-[14.5px] text-mut">{formatPercent((spent / limit) * 100)}</span></div>
      <Meter spent={spent} limit={limit} status={budgetStatus(spent, limit)} label={`Ngân sách ${item.name.toLowerCase()} sau khi lưu`} />
      <small className="mt-1.5 block text-[13.5px] text-mut">{spent > limit ? `Vượt ${formatMoney(spent - limit)}` : `Còn ${formatMoney(limit - spent)}`} trên {formatMoney(limit)}</small>
    </div>
  );
}
