"use client";
import { Bot, Check, ChevronRight, CircleArrowUp, Info, Infinity as Unlimited, Mic, ReceiptText } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { Page, SectionHead } from "@/components/page";
import { Sticker } from "@/components/sticker";
import { LoadError, Loading } from "@/components/ui/empty";
import { Meter } from "@/components/ui/meter";
import { Segmented } from "@/components/ui/segmented";
import { Tag } from "@/components/ui/tag";
import { useUser } from "@/components/user-provider";
import { dayOf, isYearly, shortDate, usedTotal, yearlySaving } from "@/lib/ai-plans";
import { cn } from "@/lib/cn";
import { formatMoney, formatNumber } from "@/lib/money";
import { daysLeft, planName, RENEW_DAYS, TIER_NAMES, TIER_PERKS, TIER_PHOTOS, TIERS } from "@/lib/plans";
import type { AiCredit, AiOrderDto, AiPlanDto, MyAiPlan, PlanTier, UpgradeQuote, UserPlan } from "@/lib/types";
import { BuySheet, type Start } from "./buy-sheet";
import { useMyAiPlan } from "./use-ai-plan";

const USAGE = [["voice", "Nói", Mic], ["receipt", "Hóa đơn", ReceiptText], ["assistant", "Trợ lý", Bot]] as const;

function UsageLine({ credit }: { credit: AiCredit }) {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-mut">
      {USAGE.map(([key, label, Icon]) => <span key={key} className="inline-flex items-center gap-1.5"><Icon aria-hidden className="size-4 text-primary" />{label} {credit.usage[key]}</span>)}
    </p>
  );
}

/** Gói đang dùng: hạng, hạn, còn mấy ngày. Hết hạn thì báo sổ chỉ xem và xuất được. */
function PlanState({ plan }: { plan: UserPlan }) {
  if (!plan.tier || !plan.until || !plan.active) {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-warn-bg px-4 py-3.5 text-warn">
        <Sticker name="ui-warning" size={30} />
        <span className="min-w-0">
          <b className="block text-[16px]">{plan.until ? `${planName(plan)} đã hết hạn ngày ${dayOf(plan.until)}` : "Bạn chưa có gói"}</b>
          <small className="block text-[14px]">{plan.until ? "Sổ cũ vẫn xem và xuất được. Chọn một gói bên dưới để ghi tiếp." : "Chọn một gói bên dưới để bắt đầu ghi sổ."}</small>
        </span>
      </div>
    );
  }
  const left = daysLeft(plan.until);
  const soon = left <= RENEW_DAYS;
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl px-4 py-3.5", soon ? "bg-warn-bg" : "bg-tint")}>
      <Sticker name={plan.trial ? "ui-star" : "ui-sparkles"} size={34} />
      <span className="min-w-0 flex-1">
        <b className="block text-[17px] text-strong">{plan.trial ? `Bạn đang dùng thử gói ${TIER_NAMES[plan.tier]}` : `Bạn đang dùng gói ${TIER_NAMES[plan.tier]}`}</b>
        <small className={cn("block text-[14px]", soon ? "text-warn" : "text-mut")}>
          Tới {dayOf(plan.until)}, còn {left} ngày.{plan.trial ? " Mua gói để ghi tiếp khi hết dùng thử." : soon ? " Gia hạn để không bị gián đoạn." : ""}
        </small>
      </span>
    </div>
  );
}

/** Lượt AI tháng này của gói (hoặc số admin đặt riêng), và lượt lẻ được tặng nếu có. */
function Quota({ credit }: { credit: AiCredit }) {
  const month = Number(credit.month.slice(5));
  if (credit.unlimited) {
    return (
      <div className="grid gap-2.5">
        <SectionHead title={`Lượt AI tháng ${month}`}><Tag tone="tint"><Unlimited />Không giới hạn</Tag></SectionHead>
        <p className="text-[15px]">Admin cho bạn dùng AI không giới hạn. Tháng này bạn đã dùng <b>{usedTotal(credit.usage)} lượt</b>.</p>
        <UsageLine credit={credit} />
      </div>
    );
  }
  const status = credit.freeLeft === 0 ? "over" : credit.freeLeft <= 5 ? "near" : "ok";
  return (
    <div className="grid gap-2.5">
      <SectionHead title={`Lượt AI tháng ${month}`}><Tag tone="mut">Làm mới {shortDate(credit.resetOn)}</Tag></SectionHead>
      <p className="flex items-baseline gap-2">
        <b className="tabular text-[40px] leading-none font-semibold tracking-tight text-strong">{formatNumber(credit.freeLeft)}</b>
        <span className="text-mut">/ {formatNumber(credit.freeQuota)} lượt còn lại</span>
      </p>
      {credit.freeQuota > 0 && <Meter spent={credit.freeUsed} limit={credit.freeQuota} status={status} label="Lượt AI tháng này đã dùng" />}
      <UsageLine credit={credit} />
      {credit.packs.length > 0 && (
        <p className="text-[14px] text-mut">
          Thêm <b className="text-ink">{formatNumber(credit.paidLeft)} lượt lẻ</b> được tặng, dùng tới {dayOf(credit.packs[0].expiresAt)}. Hết lượt của tháng mới trừ tới lượt lẻ.
        </p>
      )}
    </div>
  );
}

type Saving = ReturnType<typeof yearlySaving>;

/**
 * Một hạng gói: giá theo kỳ đang chọn, lượt AI mỗi tháng, những gì có. Gói đang dùng có nhãn và nút Gia hạn.
 * Hạng cao hơn gói đang dùng có thêm nút Nâng cấp: trả phần chênh lệch cho số ngày còn lại, giữ nguyên hạn.
 */
function TierCard({ tier, plan, saving, current, upgrade, disabled, index, onBuy, onUpgrade }: {
  tier: PlanTier; plan: AiPlanDto; saving: Saving; current: boolean; upgrade?: UpgradeQuote; disabled: boolean; index: number; onBuy: () => void; onUpgrade: () => void;
}) {
  const yearly = isYearly(plan.days);
  return (
    <li className="animate-rise stagger relative" style={{ "--i": index } as CSSProperties}>
      {plan.popular && <span className="accent-bg absolute -top-2.5 left-3.5 z-10 rounded-lg px-2 py-0.5 text-[12px] font-semibold text-white">Nhiều người chọn</span>}
      <div className={cn("flex h-full flex-col gap-3 rounded-2xl bg-white px-4 pt-4 pb-3.5 ring-1 ring-line", (current || plan.popular) && "ring-2 ring-primary")}>
        <div className="flex flex-wrap items-center gap-2">
          <b className="text-[18px] font-semibold text-primary">{TIER_NAMES[tier]}</b>
          {current && <Tag tone="tint">Đang dùng</Tag>}
          {saving && <Tag tone="good">Tiết kiệm {saving.percent}%</Tag>}
        </div>
        <div>
          <p className="flex items-baseline gap-1">
            <b className="tabular text-[28px] leading-tight font-semibold text-strong">{formatMoney(plan.price)}</b>
            <span className="text-[14.5px] text-mut">{yearly ? "/năm" : plan.days >= 28 && plan.days <= 31 ? "/tháng" : `/${plan.days} ngày`}</span>
          </p>
          <small className="block text-[13.5px] text-mut">
            {yearly ? `≈${formatMoney(Math.round(plan.price / 1200) * 100)} mỗi tháng · ` : ""}{formatNumber(plan.credits)} lượt AI mỗi tháng · {TIER_PHOTOS[tier]} ảnh mỗi ngày
          </small>
        </div>
        <ul className="grid flex-1 content-start gap-1.5 text-[14.5px]">
          {TIER_PERKS[tier].map((perk) => (
            <li key={perk} className="flex items-start gap-2"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-good" />{perk}</li>
          ))}
        </ul>
        {upgrade && (
          <div className="grid gap-2 rounded-xl bg-good-bg p-3 text-good">
            <p className="text-[14px] leading-snug">
              Nâng cấp ngay: trả thêm <b>{formatMoney(upgrade.price)}</b> cho {upgrade.daysLeft} ngày còn lại, giữ hạn tới {dayOf(upgrade.until)}.
            </p>
            <button type="button" onClick={onUpgrade} disabled={disabled}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-good px-4 font-semibold text-white transition-[filter,opacity] hover:brightness-110 disabled:opacity-50">
              <CircleArrowUp aria-hidden className="size-5" />Nâng cấp lên {TIER_NAMES[tier]}
            </button>
          </div>
        )}
        <button type="button" onClick={onBuy} disabled={disabled}
          className={cn("min-h-11 w-full rounded-xl px-4 font-semibold transition-opacity disabled:opacity-50", !upgrade && (current || plan.popular) ? "accent-bg text-white" : "bg-tint text-strong hover:bg-tint/70")}>
          {current ? `Gia hạn ${TIER_NAMES[tier]}` : upgrade ? `Mua gói ${TIER_NAMES[tier]} ${isYearly(plan.days) ? "1 năm" : "1 tháng"}` : `Chọn ${TIER_NAMES[tier]}`}
        </button>
      </div>
    </li>
  );
}

type Period = "month" | "year";

/** Các hạng gói theo kỳ đang chọn. Có cả gói tháng và gói năm thì có nút chọn kỳ hạn, gói năm ghi mức đỡ so với 12 tháng. */
function Plans({ data, onBuy, onUpgrade }: { data: MyAiPlan; onBuy: (planId: number) => void; onUpgrade: (tier: PlanTier) => void }) {
  const [period, setPeriod] = useState<Period>(data.plan.active && !data.plan.trial && data.history.some((o) => o.tier && o.status === "paid" && isYearly(o.days)) ? "year" : "month");
  const yearly = data.plans.filter((p) => isYearly(p.days));
  const both = yearly.length > 0 && yearly.length < data.plans.length;
  const inPeriod = (p: AiPlanDto) => !both || isYearly(p.days) === (period === "year");
  /** Mỗi hạng một thẻ: gói rẻ nhất của hạng đó trong kỳ đang chọn. */
  const cards = TIERS.flatMap((tier) => {
    const plan = data.plans.filter((p) => p.tier === tier && inPeriod(p)).sort((a, b) => a.price - b.price)[0];
    return plan ? [{ tier, plan }] : [];
  });
  const best = Math.max(0, ...yearly.map((p) => yearlySaving(p, data.plans)?.percent ?? 0));
  const current = data.plan.active && !data.plan.trial ? data.plan.tier : null;
  return (
    <section className="@container grid gap-3">
      <SectionHead title={data.plan.active && !data.plan.trial ? (data.upgrades.length ? "Gia hạn hoặc nâng cấp gói" : "Gia hạn hoặc đổi gói") : "Chọn gói"} />
      {both && (
        <Segmented label="Kỳ hạn gói" value={period} onChange={setPeriod} className="sm:max-w-sm"
          options={[["month", "Theo tháng"], ["year", best ? `Theo năm · −${best}%` : "Theo năm"]]} />
      )}
      {!data.canBuy && <p className="rounded-2xl bg-warn-bg px-4 py-3 text-[14.5px] text-warn">Admin chưa nhập tài khoản nhận tiền nên chưa mua được gói. Bạn quay lại sau nhé.</p>}
      {cards.length ? (
        <ul className="grid gap-3 pt-1 @2xl:grid-cols-3">
          {cards.map(({ tier, plan }, i) => (
            <TierCard key={plan.id} tier={tier} plan={plan} index={i} current={tier === current} disabled={!data.canBuy}
              upgrade={data.upgrades.find((q) => q.tier === tier)} saving={isYearly(plan.days) ? yearlySaving(plan, data.plans) : null}
              onBuy={() => onBuy(plan.id)} onUpgrade={() => onUpgrade(tier)} />
          ))}
        </ul>
      ) : (
        <p className="text-mut">Chưa có gói nào đang bán.</p>
      )}
      <p className="flex items-start gap-2 rounded-2xl bg-soft px-3.5 py-2.5 text-[14px] text-mut">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          Gia hạn cùng gói thì cộng nối tiếp hạn cũ. Nâng cấp lên gói cao hơn thì chỉ trả phần chênh lệch cho số ngày còn lại, hạn giữ nguyên.
          Mua gói khác hạng thì ngày còn lại được quy theo giá sang gói mới.
          Lượt AI làm mới ngày 1 hằng tháng, kể cả gói năm; lượt lưu ảnh làm mới mỗi ngày. AI lỗi hay đọc không ra thì không trừ lượt.
        </span>
      </p>
    </section>
  );
}

function orderLine(o: AiOrderDto): { title: string; sub: string; tag: [tone: "warn" | "good" | "danger" | "mut", text: string] } {
  const day = dayOf(o.createdAt).slice(0, 5);
  if (o.status === "pending") return { title: `${o.name} · ${formatMoney(o.price)}`, sub: `${day}, nội dung ${o.code}`, tag: ["warn", "Chờ xác nhận"] };
  if (o.status === "rejected") return { title: `${o.name} · ${formatMoney(o.price)}`, sub: o.note ? `${day} · ${o.note}` : day, tag: ["danger", "Chưa được duyệt"] };
  const note = o.note ? ` · “${o.note}”` : "";
  if (o.tier) {
    const until = o.expiresAt ? ` · hạn tới ${dayOf(o.expiresAt)}` : "";
    if (o.gift) return { title: `Admin tặng ${o.days} ngày gói ${TIER_NAMES[o.tier]}`, sub: `${day}${note}${until}`, tag: ["good", "Đã bật"] };
    return { title: `${o.name} · ${formatMoney(o.price)}`, sub: `${day}${until}`, tag: ["good", o.upgrade ? "Đã nâng cấp" : "Đã bật"] };
  }
  const expired = o.expiresAt !== null && new Date(o.expiresAt) <= new Date();
  const left = o.remaining === 0 ? "đã dùng hết" : expired ? `hết hạn ${dayOf(o.expiresAt!)}` : `còn ${formatNumber(o.remaining)}, dùng tới ${dayOf(o.expiresAt!)}`;
  if (o.gift) return { title: `Admin tặng ${formatNumber(o.credits)} lượt AI`, sub: `${day}${note} · ${left}`, tag: ["good", "Đã cộng"] };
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

/**
 * Màn Gói: gói đang dùng và lượt AI tháng này, chọn Plus, Pro, Max theo tháng hoặc năm, mua bằng chuyển khoản, lịch sử mua.
 * Admin vừa bật gói (hạn khác với lúc mở app) thì tải lại khung app, để thanh nhắc và các khóa tính năng theo gói mới.
 */
export function AiPlanScreen() {
  const query = useMyAiPlan();
  const user = useUser();
  const router = useRouter();
  const [buying, setBuying] = useState<Start | null>(null);
  const data = query.data;
  const changed = data && (data.plan.tier !== user.plan.tier || data.plan.until !== user.plan.until);
  useEffect(() => {
    if (changed) router.refresh();
  }, [changed, router]);
  return (
    <Page title="Gói" subtitle={data?.plan.tier ? `${planName(data.plan)} · chọn gói theo tính năng, trả theo tháng hoặc năm` : "Chọn gói theo tính năng, trả theo tháng hoặc năm"}>
      {!data ? (
        query.error ? <LoadError error={query.error} onRetry={query.refetch} /> : <Loading rows={6} />
      ) : (
        <>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4 md:gap-5 lg:grid-cols-[1fr_1.2fr] lg:items-start *:min-w-0">
            <PlanState plan={data.plan} />
            <Quota credit={data.credit} />
          </motion.div>
          <Plans data={data} onBuy={(planId) => setBuying({ planId })} onUpgrade={(upgrade) => setBuying({ upgrade })} />
          <History orders={data.history} onOpen={(orderId) => setBuying({ orderId })} />
        </>
      )}
      {buying && <BuySheet start={buying} onClose={() => setBuying(null)} />}
    </Page>
  );
}
