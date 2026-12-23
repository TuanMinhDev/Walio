"use client";
import { ArrowDownToLine, ArrowUpFromLine, PiggyBank, Pencil, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Columns, Page, SectionHead } from "@/components/page";
import { Button } from "@/components/ui/button";
import { LoadError, Loading } from "@/components/ui/empty";
import { Tile } from "@/components/ui/tag";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { GoalDto, GoalEntryDto, GoalEntryKind } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { GoalForm } from "./goal-form";
import { GoalRing, PaceTag } from "./goal-ui";
import { MoneySheet } from "./money-sheet";
import { useGoal } from "./use-goals";

export function GoalDetailScreen({ id }: { id: number }) {
  const { data, error, refetch } = useGoal(id);
  if (!data) {
    return <Page title="Mục tiêu">{error ? <LoadError error={error} onRetry={refetch} /> : <Loading rows={6} />}</Page>;
  }
  return <GoalDetail goal={data} />;
}

function GoalDetail({ goal }: { goal: GoalDto }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [money, setMoney] = useState<GoalEntryKind | null>(null);
  const [confirming, setConfirming] = useState(false);
  const remove = useAction(() => api.delete(`/goals/${goal.id}`), { done: "Đã xóa mục tiêu", onDone: () => router.replace("/muc-tieu"), leaves: true });
  const holder = goal.wallet?.name;
  return (
    <Page title={goal.name} subtitle={holder ? `Giữ ở ví ${holder}` : "Chưa có ví giữ tiền"}
      actions={<>
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)}><Pencil aria-hidden />Sửa</Button>
        {confirming
          ? <Button variant="danger" size="sm" disabled={remove.pending} onClick={() => remove.run()}><Trash2 aria-hidden />Bấm lần nữa để xóa</Button>
          : <Button variant="dangerGhost" size="sm" onClick={() => setConfirming(true)}><Trash2 aria-hidden />Xóa</Button>}
      </>}>
      {confirming && (
        <p className="rounded-2xl bg-danger-bg px-4 py-3 text-[15px] text-danger">
          Xóa mục tiêu thì các lần góp, rút vẫn nằm trong Giao dịch và tiền vẫn ở ví {holder ?? "cũ"}, chỉ bỏ gắn với mục tiêu này.
        </p>
      )}
      <Columns className="lg:grid-cols-[1.1fr_1fr]">
        <section className="grid justify-items-center gap-4 text-center">
          <GoalRing goal={goal} />
          <div>
            <p className="tabular text-[30px] leading-tight font-semibold tracking-tight">{formatMoney(goal.saved)}</p>
            <p className="tabular text-mut">trên {formatMoney(goal.target)}</p>
          </div>
          <dl className="grid w-full gap-1.5 sm:grid-cols-3 sm:gap-2">
            {goal.purchase ? <>
              <Fact label="Giá mua" value={formatMoney(goal.purchase.amount)} />
              <Fact label="Ngày mua" value={formatDate(goal.purchase.date)} />
              <Fact label="Đã để dành" value={formatMoney(goal.saved)} />
            </> : <>
              <Fact label="Còn thiếu" value={formatMoney(goal.left)} />
              <Fact label="Hạn" value={goal.deadline ? formatDate(goal.deadline) : "Không đặt"} />
              <Fact label="Mỗi tháng cần" value={goal.perMonth ? formatMoney(goal.perMonth) : "Tùy bạn"} />
            </>}
          </dl>
          <PaceTag goal={goal} />
          {goal.note && <p className="text-[15px] text-mut">{goal.note}</p>}
          {/* Cỡ nhỏ để ba nút vừa một hàng ở màn 360 px; chiều cao vẫn đủ 48 px cho dễ bấm. */}
          {!goal.purchase && (
            <div className="flex w-full gap-2 *:min-h-12 *:flex-auto *:whitespace-nowrap">
              <Button size="sm" onClick={() => setMoney("deposit")}><Plus aria-hidden />Góp</Button>
              <Button variant="light" size="sm" disabled={goal.saved <= 0} onClick={() => setMoney("withdraw")}><ArrowUpFromLine aria-hidden />Rút</Button>
              <Button variant="light" size="sm" onClick={() => setMoney("purchase")}><ShoppingBag aria-hidden />Đã mua</Button>
            </div>
          )}
        </section>
        <section>
          <SectionHead title="Lịch sử" />
          <ul className="mt-1 divide-y divide-line">
            {goal.entries.map((e) => <li key={e.id}><EntryRow entry={e} goal={goal.name} /></li>)}
            {goal.start > 0 && (
              <li><Row icon={<Tile><PiggyBank aria-hidden /></Tile>} title="Có sẵn" sub={`${formatDate(goal.createdOn)} · lúc tạo mục tiêu`} amount={`+${formatMoney(goal.start)}`} tone="text-good" /></li>
            )}
          </ul>
          {!goal.entries.length && !goal.start && <p className="mt-2 text-mut">Chưa góp lần nào. Bấm Góp để chuyển tiền vào ví {holder ?? "giữ tiền"}.</p>}
          {goal.entries.length > 0 && <p className="mt-3 text-[14px] text-mut">Mỗi lần góp, rút là một giao dịch chuyển ví. Muốn sửa hay xóa thì làm ở trang Giao dịch.</p>}
        </section>
      </Columns>
      {editing && <GoalForm goal={goal} onClose={() => setEditing(false)} />}
      {money && <MoneySheet goal={goal} kind={money} onClose={() => setMoney(null)} />}
    </Page>
  );
}

/** Điện thoại: một dòng nhãn trái, số phải. Màn rộng: ba ô cạnh nhau. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3 rounded-2xl bg-soft px-3.5 py-2.5 sm:block sm:px-2">
      <dt className="truncate text-[14px] text-mut sm:text-[12.5px]">{label}</dt>
      <dd className="tabular truncate text-[15px] font-semibold sm:text-[14.5px]">{value}</dd>
    </div>
  );
}

/**
 * Tiêu đề ngắn để không bị cắt trên điện thoại; dòng phụ (ngày, ví, ghi chú) được xuống tối đa hai dòng.
 * Ghi chú app tự đặt ("Góp cho iPhone 17") thì không nhắc lại, vì đang ở đúng trang mục tiêu đó.
 */
function EntryRow({ entry: e, goal }: { entry: GoalEntryDto; goal: string }) {
  const auto = { deposit: `Góp cho ${goal}`, withdraw: `Rút từ ${goal}`, purchase: `Mua ${goal}` }[e.kind];
  const via = { deposit: "từ ví", withdraw: "về ví", purchase: "bằng ví" }[e.kind];
  const sub = [formatDate(e.date), `${via} ${e.wallet.name}`, e.note && e.note !== auto ? e.note : ""].filter(Boolean).join(" · ");
  if (e.kind === "deposit") return <Row icon={<Tile tone="good"><ArrowDownToLine aria-hidden /></Tile>} title="Góp vào" sub={sub} amount={`+${formatMoney(e.amount)}`} tone="text-good" />;
  if (e.kind === "withdraw") return <Row icon={<Tile tone="warn"><ArrowUpFromLine aria-hidden /></Tile>} title="Rút ra" sub={sub} amount={`−${formatMoney(e.amount)}`} tone="text-warn" />;
  return <Row icon={<Tile><ShoppingBag aria-hidden /></Tile>} title="Đã mua" sub={sub} amount={formatMoney(e.amount)} tone="text-ink" />;
}

function Row({ icon, title, sub, amount, tone }: { icon: ReactNode; title: string; sub: string; amount: string; tone: string }) {
  return (
    <div className="flex items-center gap-3.5 py-3">
      {icon}
      <span className="min-w-0 flex-1"><b className="block truncate leading-snug">{title}</b><small className="line-clamp-2 text-[13.5px] leading-snug text-mut">{sub}</small></span>
      <b className={`tabular shrink-0 whitespace-nowrap ${tone}`}>{amount}</b>
    </div>
  );
}
