"use client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Sticker } from "@/components/sticker";
import { Button, TextButton } from "@/components/ui/button";
import { Input, MoneyBox } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { addPerson, ME, type SplitItem, type SplitMode, type SplitPlan } from "@/lib/split";

export type SplitState = {
  others: string[];
  me: boolean;
  mode: SplitMode;
  who: (string[] | undefined)[];
  custom: Record<string, number>;
  /** Rỗng là không hẹn ngày trả. */
  dueDate: string;
};
export const EMPTY_SPLIT: SplitState = { others: [], me: true, mode: "equal", who: [], custom: {}, dueDate: "" };

/** Chữ cái đầu tên trong vòng tròn. Bạn màu xanh của app, người nợ bạn màu xanh lá như khoản cho vay. */
export function PersonAvatar({ name, me = false, small = false }: { name: string; me?: boolean; small?: boolean }) {
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full font-semibold", small ? "size-9 text-[15px]" : "size-[42px] text-[17px]", me ? "bg-tint text-strong" : "bg-good-bg text-good")}>
      {name.trim().charAt(0).toLocaleUpperCase("vi")}
    </span>
  );
}

function PersonChip({ name, on, onClick, small }: { name: string; on: boolean; onClick: () => void; small?: boolean }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("inline-flex max-w-full items-center rounded-full font-medium transition-colors", small ? "min-h-9 px-3 text-[14px]" : "min-h-10 px-3.5 text-[15px]",
        on ? "bg-tint font-semibold text-strong inset-ring-2 inset-ring-primary" : "bg-soft text-mut inset-ring-1 inset-ring-line hover:bg-tint")}>
      <span className="truncate">{name}</span>
    </button>
  );
}

/** Hỏi ngay sau khi đọc hóa đơn: bạn trả hết, hay chia với người khác. Chọn rồi thì thu lại một dòng, bấm Đổi để mở lại. */
export function PayAsk({ value, open, total, onPick, onReopen }: { value: "all" | "split" | null; open: boolean; total: number; onPick: (v: "all" | "split") => void; onReopen: () => void }) {
  if (value && !open) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl bg-good-bg px-4 py-3 text-[15px]">
        <Sticker name={value === "all" ? "ui-wallet" : "ui-handshake"} size={24} />
        <p className="min-w-0 flex-1 font-medium">{value === "all" ? "Bạn trả hết hóa đơn này" : "Chia tiền với người khác"}</p>
        <TextButton onClick={onReopen}>Đổi</TextButton>
      </div>
    );
  }
  const options = [
    { key: "all" as const, sticker: "ui-wallet", title: "Tôi trả hết", sub: total ? `Ghi một khoản chi ${formatMoney(total)}` : "Ghi một khoản chi cả hóa đơn" },
    { key: "split" as const, sticker: "ui-handshake", title: "Chia với người khác", sub: "Ghi phần của bạn, ai còn nợ bao nhiêu" },
  ];
  return (
    <section aria-label="Trả cả hay chia tiền" className="grid animate-pop gap-3 rounded-[20px] bg-white p-3.5 ring-2 ring-primary shadow-[0_14px_30px_-18px_var(--primary)]">
      <div className="flex items-center gap-3">
        <Sticker name="ui-users" size={34} />
        <div className="min-w-0">
          <h3 className="font-semibold">Bạn trả cả hay chia tiền?</h3>
          <p className="text-[13.5px] leading-snug text-mut">Chia thì phần người khác thành khoản họ nợ bạn</p>
        </div>
      </div>
      <div className="grid gap-2">
        {options.map((o) => (
          <button key={o.key} type="button" aria-pressed={value === o.key} onClick={() => onPick(o.key)}
            className={cn("flex min-h-14 items-center gap-3 rounded-2xl bg-soft px-3.5 py-2.5 text-left inset-ring-1 inset-ring-line transition-colors hover:bg-tint", value === o.key && "bg-tint inset-ring-2 inset-ring-primary")}>
            <Sticker name={o.sticker} size={30} />
            <span className="grid min-w-0">
              <b className="text-[15px]">{o.title}</b>
              <span className="text-[13.5px] text-mut">{o.sub}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

type Props = {
  value: SplitState;
  onChange: (next: SplitState) => void;
  total: number;
  items: SplitItem[];
  /** Tên đã có trong Khoản nợ, gợi ý để bấm nhanh. */
  suggestions: string[];
  plan: SplitPlan;
  /** Ngày trên hóa đơn: hẹn trả phải từ ngày này. */
  date: string;
  categoryName: string;
  showErrors: boolean;
};

const MODES = [["equal", "Chia đều"], ["items", "Theo món"], ["custom", "Tự nhập"]] as const;

/**
 * Chia tiền hóa đơn: chọn ai cùng trả, cách chia (đều, theo món, tự nhập), hẹn trả nếu có.
 * Hiện ngay phần của từng người; phần của bạn thành khoản chi, phần người khác thành khoản họ nợ bạn.
 */
export function SplitBill({ value, onChange, total, items, suggestions, plan, date, categoryName, showErrors }: Props) {
  const [adding, setAdding] = useState<string | null>(null);
  const [addError, setAddError] = useState<string>();
  const { others, me, mode } = value;
  const people = me ? [ME, ...others] : others;
  const set = (patch: Partial<SplitState>) => onChange({ ...value, ...patch });
  const rest = suggestions.filter((s) => !others.some((o) => o.toLocaleLowerCase("vi") === s.toLocaleLowerCase("vi"))).slice(0, 6);

  const toggleOther = (name: string) => {
    if (others.includes(name)) {
      const custom = { ...value.custom };
      delete custom[name];
      set({ others: others.filter((o) => o !== name), who: value.who.map((w) => w?.filter((p) => p !== name)), custom });
    } else {
      const next = addPerson(others, name);
      if (next.error) setAddError(next.error);
      else set({ others: next.list });
    }
  };
  const toggleMe = () => set({ me: !me, who: value.who.map((w) => (w && me ? w.filter((p) => p !== ME) : w)) });
  const confirmAdd = () => {
    const next = addPerson(others, adding ?? "");
    if (next.error) return setAddError(next.error);
    set({ others: next.list });
    setAdding(null);
    setAddError(undefined);
  };
  const toggleItem = (index: number, person: string) => {
    const who = [...value.who];
    const now = who[index] ?? people;
    who[index] = now.includes(person) ? now.filter((p) => p !== person) : [...now, person];
    set({ who });
  };

  const listed = items.reduce((sum, i) => sum + i.amount, 0);
  const gap = total - listed;
  const typedRest = total - others.reduce((sum, o) => sum + (value.custom[o] ?? 0), 0);
  /** Phần hiện bên phải mỗi người. Tự nhập thì phần của bạn luôn là phần còn lại, kể cả khi chưa gõ xong. */
  const shareText = (person: string) => {
    if (mode === "custom" && person === ME) return typedRest < 0 ? "…" : formatMoney(typedRest);
    if (plan.problem) return "…";
    return formatMoney(person === ME ? plan.mine : plan.others.find((s) => s.person === person)?.amount ?? 0);
  };
  const itemsOf = (person: string) => (person === ME ? plan.myItems : plan.others.find((s) => s.person === person)?.items ?? []);
  const owes = `Nợ bạn${value.dueDate ? ` · hẹn trả ${formatDate(value.dueDate)}` : ""}`;

  return (
    <section aria-label="Chia tiền" className="grid grid-cols-1 gap-4 rounded-[22px] bg-white p-4 ring-1 ring-line">
      <div className="grid gap-2">
        <h3 className="text-[14.5px] font-semibold text-mut">Ai cùng trả?</h3>
        <div className="flex flex-wrap gap-2">
          <PersonChip name={ME} on={me} onClick={toggleMe} />
          {others.map((o) => <PersonChip key={o} name={o} on onClick={() => toggleOther(o)} />)}
          {rest.map((o) => <PersonChip key={o} name={o} on={false} onClick={() => toggleOther(o)} />)}
          {adding === null && (
            <button type="button" onClick={() => { setAdding(""); setAddError(undefined); }}
              className="inline-flex min-h-10 items-center gap-1 rounded-full border-[1.5px] border-dashed border-field px-3.5 text-[15px] font-medium text-strong hover:bg-tint">
              <Plus aria-hidden className="size-4" />Thêm người
            </button>
          )}
        </div>
        {adding !== null && (
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Input label="Tên người cùng trả" value={adding} maxLength={80} autoFocus placeholder="Ví dụ: Nam" error={addError}
                onChange={(e) => { setAdding(e.target.value); setAddError(undefined); }}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmAdd(); } }} />
            </div>
            <Button onClick={confirmAdd} className={addError ? "mb-7" : undefined}>Thêm</Button>
          </div>
        )}
        {adding === null && addError && <p role="alert" className="text-sm text-danger">{addError}</p>}
        {suggestions.length > 0 && <p className="text-[13px] text-mut">Tên gợi ý lấy từ những người đã có trong Khoản nợ.</p>}
      </div>

      <div className="grid gap-2">
        <h3 className="text-[14.5px] font-semibold text-mut">Chia thế nào?</h3>
        <Segmented label="Cách chia" value={mode} options={items.length ? MODES : MODES.filter(([k]) => k !== "items")} onChange={(m) => set({ mode: m })} />
        {mode === "equal" && <p className="text-[13px] text-mut">Mỗi người làm tròn tới 1.000đ, phần lẻ tính vào {me ? "bạn" : others[0] ?? "người đầu tiên"}.</p>}
        {mode === "items" && <p className="text-[13px] text-mut">Bấm tên người dùng món đó. Một món chọn nhiều người thì chia đều món đó.</p>}
        {mode === "custom" && <p className="text-[13px] text-mut">{me ? "Gõ phần của từng người, phần còn lại là của bạn." : "Gõ phần của từng người, cộng lại phải đủ tổng hóa đơn."}</p>}
      </div>

      {mode === "items" && (
        <ul className="grid gap-2">
          {items.map((item, i) => {
            const group = value.who[i] ?? people;
            return (
              <li key={i} className="grid gap-2 rounded-2xl bg-soft px-3.5 py-3">
                <p className="flex justify-between gap-3 text-[15px]"><b className="min-w-0 wrap-anywhere">{item.name}</b><span className="tabular shrink-0 text-mut">{formatMoney(item.amount)}</span></p>
                <div role="group" aria-label={`Ai dùng ${item.name}`} className="flex flex-wrap gap-1.5">
                  {people.map((p) => <PersonChip key={p} name={p} small on={group.includes(p)} onClick={() => toggleItem(i, p)} />)}
                </div>
              </li>
            );
          })}
          {gap !== 0 && total > 0 && (
            <li className="rounded-2xl bg-soft px-3.5 py-2.5 text-[14px] text-mut">
              Tổng hóa đơn {gap > 0 ? "hơn" : "kém"} tổng các món <b className="tabular text-ink">{formatMoney(Math.abs(gap))}</b> ({gap > 0 ? "phí, món đọc sót" : "giảm giá"}), chia đều cho mọi người.
            </li>
          )}
        </ul>
      )}

      {people.length > 0 && (
        <ul aria-label="Phần của từng người" className="rounded-[18px] px-3.5 ring-1 ring-line">
          {people.map((p) => {
            const mine = p === ME;
            const used = mode === "items" ? itemsOf(p).join(", ") : "";
            return (
              <li key={p} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
                <PersonAvatar name={p} me={mine} small />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p}</p>
                  <p className="truncate text-[13px] text-mut">{used || (mine ? `Ghi khoản chi · ${categoryName}` : owes)}</p>
                </div>
                {mode === "custom" && !mine ? (
                  <span className="relative w-32 shrink-0">
                    <MoneyBox aria-label={`Phần của ${p}`} value={value.custom[p] ?? 0} onValue={(amount) => set({ custom: { ...value.custom, [p]: amount } })}
                      className="tabular h-11 w-full rounded-xl border-[1.5px] border-field bg-white pr-7 pl-3 text-right text-base focus:border-primary" />
                    <span aria-hidden className="absolute top-2.5 right-2.5 text-mut">đ</span>
                  </span>
                ) : (
                  <b className="tabular shrink-0 text-[15px]">{shareText(p)}</b>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {plan.problem && (
        <p role={showErrors ? "alert" : undefined} className={cn("rounded-2xl px-4 py-2.5 text-[14.5px]", showErrors ? "bg-danger-bg text-danger" : "bg-soft text-mut")}>{plan.problem}</p>
      )}

      {others.length > 0 && (
        <Input label="Hẹn trả (nếu có)" type="date" value={value.dueDate} min={date} hint={value.dueDate ? undefined : "Để trống là không hẹn ngày"}
          onChange={(e) => set({ dueDate: e.target.value })} />
      )}
    </section>
  );
}
