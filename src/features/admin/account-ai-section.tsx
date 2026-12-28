"use client";
import { useQuery } from "@tanstack/react-query";
import { Gift, Sparkles } from "lucide-react";
import { useState } from "react";
import { SectionHead } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Meter } from "@/components/ui/meter";
import { Segmented } from "@/components/ui/segmented";
import { Tag } from "@/components/ui/tag";
import { dayOf, usageText, usedTotal } from "@/lib/ai-plans";
import { api } from "@/lib/api";
import { formatMoney, formatNumber } from "@/lib/money";
import { daysLeft, planName, TIER_NAMES, TIERS } from "@/lib/plans";
import type { AccountAi, AiOrderDto, PlanTier, UserPlan } from "@/lib/types";
import { useAction } from "@/lib/use-action";

type Mode = AccountAi["mode"];
const toNumber = (text: string) => (text.trim() === "" ? NaN : Number(text));

/** Gói đang dùng: hạng, hạn, còn mấy ngày. */
function PlanState({ plan, planAi }: { plan: UserPlan; planAi: number }) {
  if (!plan.tier || !plan.until) return <p className="text-[14.5px] text-mut">Chưa có gói nào. Sổ chỉ xem và xuất được.</p>;
  const left = daysLeft(plan.until);
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-tint px-4 py-3">
      <span className="min-w-0 flex-1">
        <b className="block">{planName(plan)}</b>
        <small className="block text-[13.5px] text-mut">
          {plan.active ? `Tới ${dayOf(plan.until)}, còn ${left} ngày · ${formatNumber(planAi)} lượt AI mỗi tháng` : `Hết hạn ${dayOf(plan.until)}, sổ chỉ xem và xuất được`}
        </small>
      </span>
      {plan.active ? <Tag tone={left <= 3 ? "warn" : "good"}>{plan.trial ? "Dùng thử" : "Đang dùng"}</Tag> : <Tag tone="danger">Hết hạn</Tag>}
    </div>
  );
}

/** Lượt AI mỗi tháng: theo gói, một số khác, hoặc không giới hạn. Đổi giữa tháng thì tính luôn cho tháng này. */
function QuotaForm({ id, ai }: { id: number; ai: AccountAi }) {
  const [mode, setMode] = useState<Mode>(ai.mode);
  const [credits, setCredits] = useState(String(ai.custom ?? ai.planAi));
  const save = useAction(() => api.put(`/admin/accounts/${id}/ai`, mode === "custom" ? { mode, credits: toNumber(credits) } : { mode }), { done: "Đã lưu lượt AI" });
  const changed = mode !== ai.mode || (mode === "custom" && toNumber(credits) !== ai.custom);
  const options = [["default", `Theo gói (${formatNumber(ai.planAi)})`], ["custom", "Đặt riêng"], ["unlimited", "Không giới hạn"]] as const;
  return (
    <form noValidate data-plain className="grid gap-3" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <h3 className="font-semibold">Lượt AI mỗi tháng</h3>
      <Segmented label="Lượt AI mỗi tháng" value={mode} options={options} onChange={setMode} className="flex-wrap" />
      {mode === "custom" && (
        <Input label="Số lượt mỗi tháng" type="number" inputMode="numeric" min={0} max={10000} value={credits} onChange={(e) => setCredits(e.target.value)} error={save.errorOf("credits")}
          hint="Thay cho lượt của gói, gia hạn hay đổi gói cũng giữ số này. Đặt 0 là chỉ dùng lượt được tặng." />
      )}
      {mode === "unlimited" && <p className="text-[14.5px] text-mut">Dùng AI thoải mái, không trừ lượt nào. App vẫn đếm để bạn xem họ dùng bao nhiêu.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={save.pending || !changed}>Lưu</Button>
        <small className="text-[13.5px] text-mut">Đổi giữa tháng thì tính luôn cho tháng này, lượt đã dùng giữ nguyên.</small>
      </div>
    </form>
  );
}

type GiftKind = "plan" | "credits";
const EMPTY_GIFT = { kind: "plan" as GiftKind, tier: "pro" as PlanTier, credits: "50", days: "30", note: "" };

/**
 * Tặng gói (bật ngay như khi mua, cùng hạng thì nối tiếp hạn) hoặc lượt AI lẻ.
 * Không tính tiền, hiện trong lịch sử của người đó là Admin tặng.
 */
function GiftForm({ id, name, onDone }: { id: number; name: string; onDone: () => void }) {
  const [form, setForm] = useState(EMPTY_GIFT);
  const credits = toNumber(form.credits);
  const days = toNumber(form.days);
  const isPlan = form.kind === "plan";
  const body = isPlan ? { kind: "plan", tier: form.tier, days, note: form.note } : { kind: "credits", credits, days, note: form.note };
  const what = isPlan ? `${days > 0 ? `${days} ngày ` : ""}gói ${TIER_NAMES[form.tier]}` : `${formatNumber(credits > 0 ? credits : 0)} lượt AI`;
  const gift = useAction(() => api.post(`/admin/accounts/${id}/ai`, body), {
    done: `Đã tặng ${what} cho ${name}`,
    onDone: () => {
      setForm(EMPTY_GIFT);
      onDone();
    },
  });
  const ready = days > 0 && (isPlan || credits > 0);
  return (
    <form noValidate data-plain className="grid gap-3 rounded-2xl bg-soft p-4" onSubmit={(e) => { e.preventDefault(); gift.run(); }}>
      <h3 className="font-semibold">Tặng cho {name}</h3>
      <Segmented label="Tặng gì" value={form.kind} options={[["plan", "Tặng gói"], ["credits", "Tặng lượt AI"]]} onChange={(kind) => setForm({ ...form, kind })} />
      {isPlan && <Segmented label="Hạng gói" value={form.tier} options={TIERS.map((t) => [t, TIER_NAMES[t]] as const)} onChange={(tier) => setForm({ ...form, tier })} />}
      <div className="grid grid-cols-2 gap-3">
        {!isPlan && <Input label="Số lượt" type="number" inputMode="numeric" min={1} value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} error={gift.errorOf("credits")} />}
        <Input label={isPlan ? "Số ngày" : "Dùng trong (ngày)"} type="number" inputMode="numeric" min={1} value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} error={gift.errorOf("days")} />
      </div>
      {isPlan && <small className="-mt-1 text-[13.5px] text-mut">Đang dùng cùng hạng thì cộng nối tiếp hạn. Khác hạng thì đổi sang hạng này, ngày còn lại quy theo giá.</small>}
      <Input label="Lời nhắn cho họ thấy" value={form.note} maxLength={255} placeholder="Ví dụ: Cảm ơn bạn góp ý" onChange={(e) => setForm({ ...form, note: e.target.value })} error={gift.errorOf("note")} />
      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" size="sm" disabled={gift.pending || !ready}><Gift aria-hidden />{ready ? `Tặng ${what}` : "Tặng"}</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>Thôi</Button>
      </div>
    </form>
  );
}

function OrderRow({ o }: { o: AiOrderDto }) {
  const expired = o.expiresAt !== null && new Date(o.expiresAt) <= new Date();
  const until = o.expiresAt ? ` · ${expired ? "hết hạn" : "tới"} ${dayOf(o.expiresAt)}` : "";
  if (o.tier) {
    return (
      <li className="flex items-center gap-3 py-3">
        <span className="min-w-0 flex-1">
          <b className="block truncate">{o.gift ? `Tặng gói ${TIER_NAMES[o.tier]} ${o.days} ngày` : o.name}</b>
          <small className="block text-[13.5px] text-mut">{o.gift ? `Admin tặng${o.note ? ` · “${o.note}”` : ""}` : formatMoney(o.price)} · {dayOf(o.decidedAt ?? o.createdAt)}{until}</small>
        </span>
        <Tag tone="good">Đã kích hoạt</Tag>
      </li>
    );
  }
  const [tone, tag] = o.remaining === 0 ? ["mut", "Đã hết"] as const : expired ? ["mut", "Hết hạn"] as const : ["good", "Đang dùng"] as const;
  const what = o.gift ? `Admin tặng${o.note ? ` · “${o.note}”` : ""}` : `${formatMoney(o.price)}`;
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="min-w-0 flex-1">
        <b className="block truncate">{o.gift ? `Tặng ${formatNumber(o.credits)} lượt` : o.name}</b>
        <small className="block text-[13.5px] text-mut">{what} · còn {formatNumber(o.remaining)} / {formatNumber(o.credits)}{until}</small>
      </span>
      <Tag tone={tone}>{tag}</Tag>
    </li>
  );
}

/** Tab Gói trong modal một người dùng: gói đang dùng, lượt AI tháng này, lượt AI riêng, các gói đã mua và tặng. */
export function AccountAiSection({ id, name }: { id: number; name: string }) {
  const ai = useQuery({ queryKey: ["account-ai", id], queryFn: () => api.get<AccountAi>(`/admin/accounts/${id}/ai`) });
  const [gifting, setGifting] = useState(false);
  const a = ai.data;
  if (!a) return <section><p className="text-mut">{ai.error ? ai.error.message : "Đang tải…"}</p></section>;
  const c = a.credit;
  const month = Number(c.month.slice(5));
  return (
    <section className="grid gap-5">
      <PlanState plan={a.plan} planAi={a.planAi} />
      <div className="grid gap-2.5">
        <SectionHead title={<span className="flex items-center gap-2"><Sparkles aria-hidden className="size-5 text-primary" />Tháng {month} đã dùng {usedTotal(c.usage)} lượt AI</span>}>
          <small className="text-[13.5px] text-mut">{usageText(c.usage)}</small>
        </SectionHead>
        {c.unlimited ? (
          <p className="text-[14.5px] text-mut">Đang dùng không giới hạn. {c.paidLeft ? `Còn ${formatNumber(c.paidLeft)} lượt được tặng để dành.` : ""}</p>
        ) : (
          <>
            {c.freeQuota > 0 && <Meter spent={c.freeUsed} limit={c.freeQuota} status={c.freeLeft === 0 ? "over" : c.freeLeft <= 5 ? "near" : "ok"} label="Lượt AI tháng này đã dùng" />}
            <small className="text-[13.5px] text-mut">Còn {c.freeLeft} / {c.freeQuota} lượt của tháng{c.paidLeft ? ` · ${formatNumber(c.paidLeft)} lượt lẻ` : ""}</small>
          </>
        )}
      </div>
      <QuotaForm key={`${a.mode}-${a.custom}`} id={id} ai={a} />
      <div className="grid gap-2">
        <SectionHead title={<span className="text-[17px]">Gói đã mua và được tặng</span>}>
          {!gifting && <Button size="sm" variant="ghost" onClick={() => setGifting(true)}><Gift aria-hidden />Tặng</Button>}
        </SectionHead>
        {gifting && <GiftForm id={id} name={name} onDone={() => setGifting(false)} />}
        {a.orders.length ? <ul className="divide-y divide-line">{a.orders.map((o) => <OrderRow key={o.id} o={o} />)}</ul> : <p className="text-[14.5px] text-mut">Chưa mua hay được tặng gói nào.</p>}
      </div>
    </section>
  );
}
