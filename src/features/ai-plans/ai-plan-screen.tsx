"use client";
import { Bot, ChevronRight, Info, Infinity as Unlimited, Mic, ReceiptText } from "lucide-react";
import { motion } from "motion/react";
import { useState, type CSSProperties } from "react";
import { Page, SectionHead } from "@/components/page";
import { Sticker } from "@/components/sticker";
import { LoadError, Loading } from "@/components/ui/empty";
import { Meter } from "@/components/ui/meter";
import { Tag } from "@/components/ui/tag";
import { dayOf, perCredit, shortDate, usedTotal } from "@/lib/ai-plans";
import { cn } from "@/lib/cn";
import { formatMoney, formatNumber } from "@/lib/money";
import type { AiCredit, AiOrderDto, AiPlanDto, MyAiPlan } from "@/lib/types";
import { BuySheet } from "./buy-sheet";
import { useMyAiPlan } from "./use-ai-plan";

const USAGE = [["voice", "Nói", Mic], ["receipt", "Hóa đơn", ReceiptText], ["assistant", "Trợ lý", Bot]] as const;

function UsageLine({ credit }: { credit: AiCredit }) {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-mut">
      {USAGE.map(([key, label, Icon]) => <span key={key} className="inline-flex items-center gap-1.5"><Icon aria-hidden className="size-4 text-primary" />{label} {credit.usage[key]}</span>)}
    </p>
  );
}

/** Lượt miễn phí còn lại của tháng, lượt đã mua còn lại và hạn dùng. */
function Quota({ credit }: { credit: AiCredit }) {
  const month = Number(credit.month.slice(5));
  if (credit.unlimited) {
    return (
      <section className="grid gap-3">
        <SectionHead title={`Lượt AI tháng ${month}`}><Tag tone="tint"><Unlimited />Không giới hạn</Tag></SectionHead>
        <p className="text-[15px]">Admin cho bạn dùng AI không giới hạn. Tháng này bạn đã dùng <b>{usedTotal(credit.usage)} lượt</b>.</p>
        <UsageLine credit={credit} />
      </section>
    );
  }
  const status = credit.freeLeft === 0 ? "over" : credit.freeLeft <= 5 ? "near" : "ok";
  return (
    <section className="grid gap-3">
      <SectionHead title={`Lượt AI tháng ${month}`}><Tag tone="mut">Làm mới {shortDate(credit.resetOn)}</Tag></SectionHead>
      <p className="flex items-baseline gap-2">
        <b className="tabular text-[44px] leading-none font-semibold tracking-tight text-strong">{credit.freeLeft}</b>
        <span className="text-mut">/ {credit.freeQuota} lượt miễn phí còn lại</span>
      </p>
      {credit.freeQuota > 0 && <Meter spent={credit.freeUsed} limit={credit.freeQuota} status={status} label="Lượt miễn phí đã dùng" />}
      <UsageLine credit={credit} />
      {credit.packs.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl bg-tint px-3.5 py-3">
          <Sticker name="ui-sparkles" size={30} />
          <div className="min-w-0 flex-1">
            <b className="block">Lượt đã mua: {formatNumber(credit.paidLeft)}</b>
            {credit.packs.map((p) => (
              <small key={p.id} className="block text-[13.5px] text-mut">
                {p.name}{credit.packs.length > 1 ? `: còn ${formatNumber(p.remaining)}` : ""}, dùng tới {dayOf(p.expiresAt)}
              </small>
            ))}
          </div>
        </div>
      )}
      <p className="text-[14.5px] text-mut">
        {credit.packs.length ? <>Dùng lượt miễn phí trước, hết mới trừ lượt đã mua. Tổng còn <b className="text-ink">{formatNumber(credit.left)} lượt</b>.</> : "Hết lượt miễn phí thì mua thêm gói bên dưới, hoặc chờ tháng sau."}
      </p>
    </section>
  );
}

function PlanCard({ plan, disabled, index, onBuy }: { plan: AiPlanDto; disabled: boolean; index: number; onBuy: () => void }) {
  return (
    <li className="animate-rise stagger @container relative" style={{ "--i": index } as CSSProperties}>
      {plan.popular && <span className="accent-bg absolute -top-2.5 left-3.5 z-10 rounded-lg px-2 py-0.5 text-[12px] font-semibold text-white">Nhiều người chọn</span>}
      <button type="button" onClick={onBuy} disabled={disabled}
        className={cn("flex h-full w-full flex-col items-stretch gap-3 rounded-2xl bg-white px-4 py-3.5 text-left ring-1 ring-line transition-shadow hover:shadow-[0_12px_28px_-18px_#0f172a59] hover:ring-primary/40 disabled:opacity-60 @min-[17rem]:flex-row @min-[17rem]:items-center",
          plan.popular && "ring-2 ring-primary")}>
        <span className="min-w-0 flex-1">
          <small className="block text-[14px] text-mut">{plan.name}</small>
          <b className="block text-[24px] leading-tight">{formatNumber(plan.credits)} <span className="text-[15px] font-normal text-mut">lượt</span></b>
          <small className="block text-[13px] text-mut">Dùng trong {plan.days} ngày · {perCredit(plan.price, plan.credits)}</small>
        </span>
        <span className="accent-bg tabular shrink-0 rounded-xl px-3.5 py-2.5 text-center font-semibold text-white">{formatMoney(plan.price)}</span>
      </button>
    </li>
  );
}

function Plans({ data, onBuy }: { data: MyAiPlan; onBuy: (planId: number) => void }) {
  return (
    <section className="@container grid gap-3">
      <SectionHead title="Mua thêm lượt" />
      {!data.canBuy && <p className="rounded-2xl bg-warn-bg px-4 py-3 text-[14.5px] text-warn">Admin chưa nhập tài khoản nhận tiền nên chưa mua được gói. Bạn quay lại sau nhé.</p>}
      {data.plans.length ? (
        <ul className="grid gap-3 pt-1 @2xl:grid-cols-2">
          {data.plans.map((p, i) => <PlanCard key={p.id} plan={p} index={i} disabled={!data.canBuy} onBuy={() => onBuy(p.id)} />)}
        </ul>
      ) : (
        <p className="text-mut">Chưa có gói nào đang bán.</p>
      )}
      <p className="flex items-start gap-2 rounded-2xl bg-soft px-3.5 py-2.5 text-[14px] text-mut">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>AI lỗi hay đọc không ra thì không trừ lượt. Nhập tay không tốn lượt.</span>
      </p>
    </section>
  );
}

function orderLine(o: AiOrderDto): { title: string; sub: string; tag: [tone: "warn" | "good" | "danger" | "mut", text: string] } {
  const day = dayOf(o.createdAt).slice(0, 5);
  if (o.status === "pending") return { title: `${o.name} · ${formatMoney(o.price)}`, sub: `${day}, nội dung ${o.code}`, tag: ["warn", "Chờ xác nhận"] };
  if (o.status === "rejected") return { title: `${o.name} · ${formatMoney(o.price)}`, sub: o.note ? `${day} · ${o.note}` : day, tag: ["danger", "Chưa được duyệt"] };
  const expired = o.expiresAt !== null && new Date(o.expiresAt) <= new Date();
  const left = o.remaining === 0 ? "đã dùng hết" : expired ? `hết hạn ${dayOf(o.expiresAt!)}` : `còn ${formatNumber(o.remaining)}, dùng tới ${dayOf(o.expiresAt!)}`;
  if (o.gift) return { title: `Admin tặng ${formatNumber(o.credits)} lượt`, sub: `${day}${o.note ? ` · “${o.note}”` : ""} · ${left}`, tag: ["good", "Đã cộng"] };
  return { title: `${o.name} · ${formatMoney(o.price)}`, sub: `${day} · ${left}`, tag: ["good", `Đã cộng ${formatNumber(o.credits)} lượt`] };
}

/** Lịch sử mua và được tặng. Đơn đang chờ bấm vào được để xem lại mã QR hoặc hủy. */
function History({ orders, onOpen }: { orders: AiOrderDto[]; onOpen: (id: number) => void }) {
  if (!orders.length) return null;
  return (
    <section>
      <SectionHead title="Lịch sử mua" />
      <ul className="mt-1 divide-y divide-line">
        {orders.map((o) => {
          const { title, sub, tag } = orderLine(o);
          const body = (
            <>
              <span className="min-w-0 flex-1"><b className="block">{title}</b><small className="block text-[13.5px] text-mut">{sub}</small></span>
              <Tag tone={tag[0]}>{tag[1]}</Tag>
              {o.status === "pending" && <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />}
            </>
          );
          return (
            <li key={o.id}>
              {o.status === "pending" ? (
                <button type="button" onClick={() => onOpen(o.id)} className="-mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-2xl px-2 py-3 text-left hover:bg-soft">{body}</button>
              ) : (
                <div className="flex items-center gap-3 py-3">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Màn Gói AI: lượt AI tháng này, mua thêm gói bằng chuyển khoản, lịch sử mua. */
export function AiPlanScreen() {
  const plan = useMyAiPlan();
  const [buying, setBuying] = useState<{ planId: number } | { orderId: number } | null>(null);
  const data = plan.data;
  return (
    <Page title="Gói AI" subtitle="Lượt AI cho Nói, Chụp hóa đơn và Trợ lý">
      {!data ? (
        plan.error ? <LoadError error={plan.error} onRetry={plan.refetch} /> : <Loading rows={6} />
      ) : (
        <>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4 md:gap-5 lg:grid-cols-[1fr_1.3fr] lg:items-start *:min-w-0">
            <Quota credit={data.credit} />
            {data.credit.unlimited ? <History orders={data.history} onOpen={(orderId) => setBuying({ orderId })} /> : <Plans data={data} onBuy={(planId) => setBuying({ planId })} />}
          </motion.div>
          {!data.credit.unlimited && <History orders={data.history} onOpen={(orderId) => setBuying({ orderId })} />}
        </>
      )}
      {buying && <BuySheet start={buying} onClose={() => setBuying(null)} />}
    </Page>
  );
}
