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
import type { AccountAi, AiOrderDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";

type Mode = AccountAi["mode"];
const toNumber = (text: string) => (text.trim() === "" ? NaN : Number(text));

/** Đặt lượt miễn phí riêng: theo mức chung, một số khác, hoặc không giới hạn. Đổi giữa tháng thì tính luôn cho tháng này. */
function QuotaForm({ id, ai }: { id: number; ai: AccountAi }) {
  const [mode, setMode] = useState<Mode>(ai.mode);
  const [credits, setCredits] = useState(String(ai.custom ?? ai.freeDefault));
  const save = useAction(() => api.put(`/admin/accounts/${id}/ai`, mode === "custom" ? { mode, credits: toNumber(credits) } : { mode }), { done: "Đã lưu lượt miễn phí" });
  const changed = mode !== ai.mode || (mode === "custom" && toNumber(credits) !== ai.custom);
  const options = [["default", `Mức chung (${ai.freeDefault})`], ["custom", "Đặt riêng"], ["unlimited", "Không giới hạn"]] as const;
  return (
    <form noValidate data-plain className="grid gap-3" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <h3 className="font-semibold">Lượt miễn phí mỗi tháng</h3>
      <Segmented label="Lượt miễn phí mỗi tháng" value={mode} options={options} onChange={setMode} className="flex-wrap" />
      {mode === "custom" && (
        <Input label="Số lượt mỗi tháng" type="number" inputMode="numeric" min={0} max={10000} value={credits} onChange={(e) => setCredits(e.target.value)} error={save.errorOf("credits")}
          hint="Đặt 0 là người này chỉ dùng lượt đã mua." />
      )}
      {mode === "unlimited" && <p className="text-[14.5px] text-mut">Dùng AI thoải mái, không trừ lượt nào. App vẫn đếm để bạn xem họ dùng bao nhiêu.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={save.pending || !changed}>Lưu</Button>
        <small className="text-[13.5px] text-mut">Đổi giữa tháng thì tính luôn cho tháng này, lượt đã dùng giữ nguyên.</small>
      </div>
    </form>
  );
}

const EMPTY_GIFT = { credits: "50", days: "30", note: "" };

/** Tặng lượt: không tính tiền, cộng ngay, hiện trong lịch sử của người đó là Admin tặng. */
function GiftForm({ id, name, onDone }: { id: number; name: string; onDone: () => void }) {
  const [form, setForm] = useState(EMPTY_GIFT);
  const credits = toNumber(form.credits);
  const gift = useAction(() => api.post(`/admin/accounts/${id}/ai`, { credits, days: toNumber(form.days), note: form.note }), {
    done: `Đã tặng ${form.credits} lượt cho ${name}`,
    onDone: () => {
      setForm(EMPTY_GIFT);
      onDone();
    },
  });
  return (
    <form noValidate data-plain className="grid gap-3 rounded-2xl bg-soft p-4" onSubmit={(e) => { e.preventDefault(); gift.run(); }}>
      <h3 className="font-semibold">Tặng lượt cho {name}</h3>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Số lượt" type="number" inputMode="numeric" min={1} value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} error={gift.errorOf("credits")} />
        <Input label="Dùng trong (ngày)" type="number" inputMode="numeric" min={1} value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} error={gift.errorOf("days")} />
      </div>
      <Input label="Lời nhắn cho họ thấy" value={form.note} maxLength={255} placeholder="Ví dụ: Cảm ơn bạn góp ý" onChange={(e) => setForm({ ...form, note: e.target.value })} error={gift.errorOf("note")} />
      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" size="sm" disabled={gift.pending || !(credits > 0)}><Gift aria-hidden />{credits > 0 ? `Tặng ${formatNumber(credits)} lượt` : "Tặng lượt"}</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>Thôi</Button>
      </div>
    </form>
  );
}

function OrderRow({ o }: { o: AiOrderDto }) {
  const expired = o.expiresAt !== null && new Date(o.expiresAt) <= new Date();
  const [tone, tag] = o.remaining === 0 ? ["mut", "Đã hết"] as const : expired ? ["mut", "Hết hạn"] as const : ["good", "Đang dùng"] as const;
  const what = o.gift ? `Admin tặng${o.note ? ` · “${o.note}”` : ""}` : `${formatMoney(o.price)}`;
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="min-w-0 flex-1">
        <b className="block truncate">{o.gift ? `Tặng ${formatNumber(o.credits)} lượt` : o.name}</b>
        <small className="block text-[13.5px] text-mut">
          {what} · còn {formatNumber(o.remaining)} / {formatNumber(o.credits)}{o.expiresAt ? ` · ${expired ? "hết hạn" : "dùng tới"} ${dayOf(o.expiresAt)}` : ""}
        </small>
      </span>
      <Tag tone={tone}>{tag}</Tag>
    </li>
  );
}

/** Tab Gói AI trong modal một người dùng: lượt tháng này, lượt miễn phí riêng, gói đã mua và tặng lượt. */
export function AccountAiSection({ id, name }: { id: number; name: string }) {
  const ai = useQuery({ queryKey: ["account-ai", id], queryFn: () => api.get<AccountAi>(`/admin/accounts/${id}/ai`) });
  const [gifting, setGifting] = useState(false);
  const a = ai.data;
  if (!a) return <section><p className="text-mut">{ai.error ? ai.error.message : "Đang tải…"}</p></section>;
  const c = a.credit;
  const month = Number(c.month.slice(5));
  return (
    <section className="grid gap-5">
      <div className="grid gap-2.5">
        <SectionHead title={<span className="flex items-center gap-2"><Sparkles aria-hidden className="size-5 text-primary" />Tháng {month} đã dùng {usedTotal(c.usage)} lượt</span>}>
          <small className="text-[13.5px] text-mut">{usageText(c.usage)}</small>
        </SectionHead>
        {c.unlimited ? (
          <p className="text-[14.5px] text-mut">Đang dùng không giới hạn. {c.paidLeft ? `Còn ${formatNumber(c.paidLeft)} lượt đã mua để dành.` : ""}</p>
        ) : (
          <>
            {c.freeQuota > 0 && <Meter spent={c.freeUsed} limit={c.freeQuota} status={c.freeLeft === 0 ? "over" : c.freeLeft <= 5 ? "near" : "ok"} label="Lượt miễn phí đã dùng" />}
            <small className="text-[13.5px] text-mut">Còn {c.freeLeft} / {c.freeQuota} lượt miễn phí · {formatNumber(c.paidLeft)} lượt đã mua</small>
          </>
        )}
      </div>
      <QuotaForm key={`${a.mode}-${a.custom}`} id={id} ai={a} />
      <div className="grid gap-2">
        <SectionHead title={<span className="text-[17px]">Lượt đã mua và được tặng</span>}>
          {!gifting && <Button size="sm" variant="ghost" onClick={() => setGifting(true)}><Gift aria-hidden />Tặng lượt</Button>}
        </SectionHead>
        {gifting && <GiftForm id={id} name={name} onDone={() => setGifting(false)} />}
        {a.orders.length ? <ul className="divide-y divide-line">{a.orders.map((o) => <OrderRow key={o.id} o={o} />)}</ul> : <p className="text-[14.5px] text-mut">Chưa mua hay được tặng lượt nào.</p>}
      </div>
    </section>
  );
}
