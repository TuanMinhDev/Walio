"use client";
import { useState } from "react";
import { CategoryTile } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { MoneyBox, MoneyInput } from "@/components/ui/field";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import type { BudgetMonth } from "@/lib/types";
import { useAction } from "@/lib/use-action";

export function BudgetForm({ budget, onClose }: { budget: BudgetMonth; onClose: () => void }) {
  const [limits, setLimits] = useState(() => new Map(budget.items.map((i) => [i.categoryId, i.limit ?? 0])));
  const [total, setTotal] = useState(budget.explicitTotal ?? 0);
  const sum = [...limits.values()].reduce((a, b) => a + b, 0);
  const save = useAction(
    () => api.put("/budgets", { month: budget.month, total: total || null, items: [...limits].map(([categoryId, limit]) => ({ categoryId, limit: limit || null })) }),
    { done: "Đã lưu ngân sách", onDone: onClose },
  );
  return (
    <form noValidate className="grid items-start gap-x-14 gap-y-8 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <section className="min-w-0">
        <h2>Hạn mức từng danh mục</h2>
        <p className="mt-1 text-[14.5px] text-mut">Để trống nếu không muốn giới hạn.</p>
        <ul className="mt-2 divide-y divide-line">
          {budget.items.map((item) => (
            <li key={item.categoryId} className="flex items-center gap-3.5 py-2.5">
              <CategoryTile icon={item.icon} />
              <span className="min-w-0 flex-1"><b className="block truncate">{item.name}</b><small className="text-[13.5px] text-mut">Đã chi {formatMoney(item.spent)}</small></span>
              <span className="relative w-[9.5rem] shrink-0">
                <MoneyBox aria-label={`Hạn mức ${item.name.toLowerCase()}`} value={limits.get(item.categoryId) ?? 0} onValue={(v) => setLimits(new Map(limits).set(item.categoryId, v))}
                  className="tabular h-12 w-full rounded-xl border-[1.5px] border-field pr-7 pl-3 text-right" />
                <span aria-hidden className="absolute top-3 right-3 text-mut">đ</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <aside className="grid gap-4 rounded-[18px] bg-soft p-6 xl:sticky xl:top-6">
        <h2>Cả tháng</h2>
        <p className="flex justify-between gap-3"><span className="text-mut">Tổng các danh mục</span><b className="tabular">{formatMoney(sum)}</b></p>
        <MoneyInput label="Đặt riêng hạn mức cả tháng" value={total} onValue={setTotal} placeholder="Không bắt buộc" hint="Để trống thì lấy tổng các danh mục." error={save.errorOf("total")} />
        {total > 0 && total < sum && <p className="text-[14.5px] text-warn">Tổng các danh mục đang cao hơn hạn mức cả tháng {formatMoney(sum - total)}.</p>}
        <div className="flex gap-2.5">
          <Button type="submit" className="flex-1" disabled={save.pending}>Lưu ngân sách</Button>
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
        </div>
      </aside>
    </form>
  );
}
