"use client";
import { Copy, Pencil } from "lucide-react";
import { useState } from "react";
import { MonthSwitcher } from "@/components/month-switcher";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Empty, LoadError, Loading } from "@/components/ui/empty";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import { addMonths, monthOf } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { BudgetMonth } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { BudgetForm } from "./budget-form";
import { BudgetView } from "./budget-view";
import { useBudget } from "./use-budget";

function summary({ limit, spent, daysLeft }: BudgetMonth) {
  if (!limit) return "Chưa đặt hạn mức cho tháng này";
  const left = limit - spent;
  if (left < 0) return `Đã vượt ${formatMoney(-left)}`;
  return daysLeft ? `Còn ${formatMoney(left)} cho ${daysLeft} ngày, tức ${formatMoney(left / daysLeft)} mỗi ngày` : `Còn dư ${formatMoney(left)}`;
}

export function BudgetScreen() {
  const thisMonth = monthOf(useToday());
  const [month, setMonth] = useState(thisMonth);
  const [editing, setEditing] = useState(false);
  const { data, error, refetch } = useBudget(month);
  const copy = useAction(() => api.post("/budgets/copy", { month }), { done: "Đã chép hạn mức tháng trước" });
  const ready = data?.month === month ? data : undefined;
  const goTo = (next: string) => { setMonth(next); setEditing(false); };
  return (
    <Page title="Ngân sách" subtitle={ready ? summary(ready) : "Đang tải"}
      actions={<>
        <MonthSwitcher month={month} max={addMonths(thisMonth, 1)} onChange={goTo} />
        {ready && ready.limit > 0 && !editing && <Button variant="light" className="max-sm:px-3.5" onClick={() => setEditing(true)}><Pencil aria-hidden className="max-sm:hidden" />Sửa hạn mức</Button>}
      </>}>
      {!ready ? error ? <LoadError error={error} onRetry={refetch} /> : <Loading rows={7} />
        : editing ? <BudgetForm key={month} budget={ready} onClose={() => setEditing(false)} />
        : ready.limit ? <BudgetView budget={ready} />
        : (
          <Empty title="Tháng này chưa có ngân sách" text="Đặt hạn mức cho từng danh mục, sổ sẽ báo khi bạn dùng tới 80% và khi vượt.">
            <div className="flex flex-wrap justify-center gap-2.5">
              <Button onClick={() => setEditing(true)}>Đặt hạn mức</Button>
              <Button variant="ghost" disabled={copy.pending} onClick={() => copy.run()}><Copy aria-hidden />Chép từ tháng trước</Button>
            </div>
          </Empty>
        )}
    </Page>
  );
}
