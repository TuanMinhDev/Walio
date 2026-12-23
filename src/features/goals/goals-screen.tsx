"use client";
import { Plus, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Page } from "@/components/page";
import { Sticker } from "@/components/sticker";
import { Button } from "@/components/ui/button";
import { LoadError, Loading } from "@/components/ui/empty";
import { Segmented } from "@/components/ui/segmented";
import { formatMoney } from "@/lib/money";
import type { GoalEntryKind, GoalList } from "@/lib/types";
import { GoalCard } from "./goal-card";
import { GoalForm } from "./goal-form";
import { MoneySheet } from "./money-sheet";
import { useGoals } from "./use-goals";

type Tab = "saving" | "bought";

/** Danh sách mục tiêu: tổng đang để dành, các mục tiêu đang góp, các món đã mua. */
export function GoalsScreen() {
  const { data, error, refetch } = useGoals();
  const [adding, setAdding] = useState(false);
  const [money, setMoney] = useState<{ id: number; kind: GoalEntryKind } | null>(null);
  // Lấy mục tiêu từ danh sách mới nhất, để tấm góp tiền thấy số vừa cập nhật.
  const moneyGoal = money && data?.items.find((g) => g.id === money.id);
  return (
    <Page title="Mục tiêu" subtitle="Tích góp để mua món bạn muốn"
      actions={data && data.items.length > 0 && <Button onClick={() => setAdding(true)}><Plus aria-hidden />Thêm mục tiêu</Button>}>
      {!data ? error ? <LoadError error={error} onRetry={refetch} /> : <Loading rows={4} />
        : data.items.length ? <Goals list={data} onDeposit={(id) => setMoney({ id, kind: "deposit" })} />
        : <FirstGoal onAdd={() => setAdding(true)} />}
      {adding && <GoalForm onClose={() => setAdding(false)} />}
      {money && moneyGoal && <MoneySheet goal={moneyGoal} kind={money.kind} onClose={() => setMoney(null)} />}
    </Page>
  );
}

function Goals({ list, onDeposit }: { list: GoalList; onDeposit: (id: number) => void }) {
  const [tab, setTab] = useState<Tab>("saving");
  const saving = list.items.filter((g) => !g.purchase);
  const bought = list.items.filter((g) => g.purchase);
  const shown = tab === "saving" ? saving : bought;
  return (
    <>
      <div className="hero-bg relative isolate flex items-center gap-4 overflow-hidden rounded-[26px] px-5 py-5 text-hero-ink sm:px-7 sm:py-6">
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] text-hero-mut">Đang để dành</p>
          <p className="tabular truncate text-[32px] leading-tight font-semibold tracking-tight sm:text-[38px]">{formatMoney(list.saving)}</p>
          <p className="text-[14.5px] text-hero-mut">cho {saving.length} mục tiêu{bought.length ? `, đã mua ${bought.length} món` : ""}</p>
        </div>
        <Sticker name="piggy" size={84} className="animate-float -my-2 shrink-0 drop-shadow-[0_6px_10px_#0a14304d]" />
      </div>
      {list.shortfalls.map((s) => (
        <p key={s.wallet.id} role="status" className="flex items-start gap-2.5 rounded-2xl bg-warn-bg px-4 py-3 text-[15px] text-warn">
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>Ví {s.wallet.name} còn <b className="tabular">{formatMoney(s.balance)}</b>, ít hơn số các mục tiêu đang giữ (<b className="tabular">{formatMoney(s.held)}</b>). Có thể bạn đã tiêu bớt tiền để dành.</span>
        </p>
      ))}
      <Segmented label="Lọc mục tiêu" value={tab} onChange={setTab} className="sm:max-w-sm"
        options={[["saving", `Đang góp (${saving.length})`], ["bought", `Đã mua (${bought.length})`]]} />
      {shown.length
        ? <div className="grid gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-3">{shown.map((g, i) => <GoalCard key={g.id} goal={g} index={i} onDeposit={() => onDeposit(g.id)} />)}</div>
        : <p className="px-1 py-6 text-center text-mut">{tab === "saving" ? "Không còn mục tiêu nào đang góp. Bấm Thêm mục tiêu để đặt món tiếp theo." : "Chưa mua món nào. Góp đủ tiền rồi bấm Đã mua nhé."}</p>}
    </>
  );
}

function FirstGoal({ onAdd }: { onAdd: () => void }) {
  return (
    <section className="grid justify-items-center gap-3 py-10 text-center">
      <Sticker name="piggy" size={96} className="animate-float" />
      <h2>Chưa có mục tiêu nào</h2>
      <p className="max-w-[30em] text-mut">Đặt một món bạn muốn mua: app nhớ bạn đã để dành bao nhiêu, còn thiếu bao nhiêu và mỗi tháng nên góp bao nhiêu.</p>
      <Button onClick={onAdd}><Plus aria-hidden />Đặt mục tiêu đầu tiên</Button>
    </section>
  );
}
