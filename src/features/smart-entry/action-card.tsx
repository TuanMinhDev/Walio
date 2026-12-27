"use client";
import { Trash2 } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { ShortfallNote } from "@/components/shortfall";
import { Sticker } from "@/components/sticker";
import { Input, MoneyInput, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { WALLET_TYPES } from "@/components/wallet-card";
import { cn } from "@/lib/cn";
import { formatDayMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Shortfall } from "@/lib/shortfall";
import type { RefKey, SmartDraft, VoiceAction, WalletType } from "@/lib/types";
import { DraftCard } from "./draft-card";
import { actionProblem, goalOf, walletName, type Book } from "./voice-actions";

type Props = {
  action: VoiceAction;
  index: number;
  book: Book;
  today: string;
  showErrors: boolean;
  onChange: (next: VoiceAction) => void;
  onRemove: () => void;
  shortfall?: Shortfall;
};

const HEADS: Record<VoiceAction["kind"], { sticker: string; title: string }> = {
  wallet: { sticker: "ui-bank", title: "Tạo ví mới" },
  transfer: { sticker: "ui-transfer", title: "Chuyển tiền giữa ví" },
  goal: { sticker: "ui-target", title: "Mục tiêu tiết kiệm" },
  goalEntry: { sticker: "ui-target", title: "Góp, rút mục tiêu" },
  debt: { sticker: "ui-handshake", title: "Khoản nợ mới" },
  payment: { sticker: "ui-handshake", title: "Trả, thu khoản nợ" },
  edit: { sticker: "ui-memo", title: "Sửa khoản đã ghi" },
};

/** Ô chọn ví: ví đang có kèm số dư, ví mới trong cùng câu nói, và các lựa chọn thêm (tiền mới vào, ví Tiết kiệm mới...). */
function WalletPick({ label, value, book, extra = [], onChange, error, exclude }: {
  label: string; value: string | null; book: Book; extra?: [string, string][]; onChange: (v: string | null) => void; error?: string; exclude?: string | null;
}) {
  const fresh = book.actions.flatMap((a) => (a.kind === "wallet" ? [a] : [])).map((w, i) => [`n:${i}`, `${w.name || "Ví mới"} (ví mới)`] as [string, string]);
  const own = book.wallets.filter((w) => !w.isArchived).map((w) => [`w:${w.id}`, `${w.name} · ${formatMoney(w.balance)}`] as [string, string]);
  return (
    <Select label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} error={error}>
      {!extra.some(([k]) => k === "") && <option value="" disabled>Chọn</option>}
      {[...extra, ...own, ...fresh].filter(([k]) => k !== exclude).map(([k, text]) => <option key={k} value={k}>{text}</option>)}
    </Select>
  );
}

/** Hỏi tiền nạp vào ví lấy từ đâu khi câu nói không nhắc: từ ví khác, hay tiền mới vào (ghi khoản thu). */
function SourceAsk({ amount, to, book, onPick }: { amount: number; to: RefKey | null; book: Book; onPick: (from: RefKey | "income") => void }) {
  const wallets = book.wallets.filter((w) => !w.isArchived && `w:${w.id}` !== to);
  return (
    <div className="grid gap-2.5 rounded-2xl bg-tint/60 p-3">
      <div className="flex items-center gap-2.5">
        <Sticker name="ui-cash" size={28} />
        <div className="min-w-0">
          <p className="font-semibold">{amount ? `${formatMoney(amount)} này lấy từ đâu?` : "Tiền này lấy từ đâu?"}</p>
          <p className="text-[13px] leading-snug text-mut">Chuyển từ ví khác thì tổng tiền không đổi; tiền mới thì ghi là khoản thu</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {wallets.map((w) => {
          const Icon = WALLET_TYPES[w.type].icon;
          return (
            <button key={w.id} type="button" onClick={() => onPick(`w:${w.id}`)}
              className="flex min-h-12 min-w-0 items-center gap-2 rounded-xl bg-white px-2.5 py-1.5 text-left inset-ring-1 inset-ring-line hover:bg-tint">
              <Icon aria-hidden className="size-[18px] shrink-0 text-strong" />
              <span className="grid min-w-0"><b className="truncate text-[14px]">{w.name}</b><span className={cn("tabular text-[12.5px]", w.balance < amount ? "text-warn" : "text-mut")}>{formatMoney(w.balance)}</span></span>
            </button>
          );
        })}
        <button type="button" onClick={() => onPick("income")}
          className="col-span-2 flex min-h-12 items-center gap-2 rounded-xl bg-white px-2.5 py-1.5 text-left inset-ring-1 inset-ring-line hover:bg-tint">
          <Sticker name="coin" size={20} />
          <span className="grid min-w-0"><b className="text-[14px]">Tiền mới vào</b><span className="text-[12.5px] text-mut">Ghi khoản thu vào {walletName(to, book)}, ví dụ được cho, lương</span></span>
        </button>
      </div>
    </div>
  );
}

/** Một việc AI hiểu từ câu nói, sửa được từng ô trước khi bấm Làm. Thiếu gì thì ô đó viền đỏ sau khi bấm Làm. */
export function ActionCard({ action: a, index, book, today, showErrors, onChange, onRemove, shortfall }: Props) {
  const problem = showErrors ? actionProblem(a, book) : null;
  const err = (...match: string[]) => (problem && match.some((m) => problem.startsWith(m)) ? problem : undefined);
  const set = (patch: Partial<VoiceAction>) => onChange({ ...a, ...patch } as VoiceAction);
  const head = HEADS[a.kind];
  let title = head.title;
  let fields: ReactNode;

  switch (a.kind) {
    case "wallet":
      fields = (
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Input label="Tên ví" value={a.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} error={err("Nhập tên ví", "Đã có ví", "Hai ví")} /></div>
          <Select label="Loại" value={a.type} onChange={(e) => set({ type: e.target.value as WalletType })}>
            {(Object.keys(WALLET_TYPES) as WalletType[]).map((t) => <option key={t} value={t}>{WALLET_TYPES[t].name}</option>)}
          </Select>
          <MoneyInput label="Số dư ban đầu" value={a.openingBalance} onValue={(openingBalance) => set({ openingBalance })} />
        </div>
      );
      break;
    case "transfer":
      if (a.from === "income") title = `Nạp tiền vào ${walletName(a.to, book)}`;
      fields = (
        <>
          {a.from === null && <SourceAsk amount={a.amount} to={a.to} book={book} onPick={(from) => set({ from })} />}
          <div className="grid grid-cols-2 gap-3">
            <WalletPick label="Từ" value={a.from} book={book} extra={[["income", "Tiền mới vào (khoản thu)"]]} exclude={a.to} onChange={(from) => set({ from })} error={err("Chọn tiền lấy", "Hai ví")} />
            <WalletPick label="Sang ví" value={a.to} book={book} exclude={a.from} onChange={(to) => set({ to })} error={err("Chọn ví nhận")} />
            <MoneyInput label="Số tiền" value={a.amount} onValue={(amount) => set({ amount })} error={err("Nhập số tiền")} />
            <Input label="Ngày" type="date" value={a.date} max={today} min="2000-01-01" onChange={(e) => e.target.value && set({ date: e.target.value })} />
          </div>
        </>
      );
      break;
    case "goal":
      fields = (
        <div className="grid grid-cols-2 gap-3">
          <Input label="Mua gì" value={a.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} error={err("Nhập tên món")} />
          <MoneyInput label="Cần" value={a.target} onValue={(target) => set({ target })} error={err("Nhập số tiền cần")} />
          <Input label="Hạn (nếu có)" type="date" value={a.deadline ?? ""} min={today} onChange={(e) => set({ deadline: e.target.value || null })} />
          <WalletPick label="Ví giữ tiền" value={a.wallet} book={book} extra={[["new", "Tạo ví Tiết kiệm mới"]]} onChange={(wallet) => set({ wallet })} error={err("Chọn ví giữ tiền")} />
        </div>
      );
      break;
    case "goalEntry": {
      const goal = goalOf(a.goal, book);
      const goals = [
        ...book.goals.filter((g) => !g.purchase).map((g) => [`g:${g.id}`, `${g.name} · có ${formatMoney(g.saved)}`]),
        ...book.actions.filter((x) => x.kind === "goal").map((g, i) => [`n:${i}`, `${g.name || "Mục tiêu"} (mới)`]),
      ];
      title = goal ? `${a.entry === "deposit" ? "Góp vào" : "Rút từ"} ${goal.name}` : head.title;
      fields = (
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Segmented label="Góp hay rút" value={a.entry} options={[["deposit", "Góp vào"], ["withdraw", "Rút ra"]]} onChange={(entry) => set({ entry })} /></div>
          <Select label="Mục tiêu" value={a.goal ?? ""} onChange={(e) => set({ goal: e.target.value || null })} error={err("Chọn mục tiêu")}>
            <option value="" disabled>Chọn</option>
            {goals.map(([k, text]) => <option key={k} value={k}>{text}</option>)}
          </Select>
          <MoneyInput label="Số tiền" value={a.amount} onValue={(amount) => set({ amount })} error={err("Nhập số tiền", "Mục tiêu chỉ")} />
          <WalletPick label={a.entry === "deposit" ? "Lấy từ ví" : "Về ví"} value={a.wallet} book={book} exclude={goal?.holder} onChange={(wallet) => set({ wallet })} error={err("Chọn ví", "Chọn ví khác")} />
          <Input label="Ngày" type="date" value={a.date} max={today} min="2000-01-01" onChange={(e) => e.target.value && set({ date: e.target.value })} />
        </div>
      );
      break;
    }
    case "debt":
      title = a.direction === "lent" ? "Cho vay" : "Đi vay";
      fields = (
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Segmented label="Cho vay hay đi vay" value={a.direction} options={[["lent", "Cho vay"], ["borrowed", "Đi vay"]]} onChange={(direction) => set({ direction })} /></div>
          <Input label={a.direction === "lent" ? "Cho ai vay" : "Vay của ai"} value={a.person} maxLength={80} onChange={(e) => set({ person: e.target.value })} error={err("Nhập tên người")} />
          <MoneyInput label="Số tiền" value={a.amount} onValue={(amount) => set({ amount })} error={err("Nhập số tiền")} />
          <WalletPick label={a.direction === "lent" ? "Tiền lấy từ ví" : "Tiền vào ví"} value={a.wallet} book={book} extra={[["", "Không gắn ví, chỉ ghi sổ"]]} onChange={(wallet) => set({ wallet })} />
          <Input label="Hẹn trả (nếu có)" type="date" value={a.dueDate ?? ""} min={a.date} onChange={(e) => set({ dueDate: e.target.value || null })} />
        </div>
      );
      break;
    case "payment": {
      const debt = book.debts.find((d) => d.id === a.debtId);
      const open = book.debts.filter((d) => !d.isSettled);
      title = debt ? (debt.direction === "lent" ? `${debt.person} trả bạn` : `Bạn trả ${debt.person}`) : head.title;
      fields = (
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Select label="Khoản nợ" value={a.debtId ?? ""} onChange={(e) => set({ debtId: Number(e.target.value) || null })} error={err("Chưa thấy", "Chọn khoản nợ")}>
              <option value="" disabled>Chọn</option>
              {open.map((d) => <option key={d.id} value={d.id}>{d.direction === "lent" ? `${d.person} nợ bạn` : `Bạn nợ ${d.person}`} · còn {formatMoney(d.remaining)}{d.note ? ` · ${d.note}` : ""}</option>)}
            </Select>
          </div>
          <MoneyInput label="Số tiền" value={a.amount} onValue={(amount) => set({ amount })} error={err("Nhập số tiền", "Khoản này chỉ")} />
          <WalletPick label={debt?.direction === "borrowed" ? "Trả từ ví" : "Nhận vào ví"} value={a.wallet} book={book} extra={[["", "Không gắn ví, chỉ ghi sổ"]]} onChange={(wallet) => set({ wallet })} />
        </div>
      );
      break;
    }
    case "edit": {
      const b = a.before;
      title = `Sửa ${b.note || "khoản đã ghi"}`;
      fields = (
        <>
          <p className="rounded-2xl bg-soft px-3.5 py-2.5 text-[14px] text-mut">
            Trước: <b className="font-medium text-ink">{b.note || "Không ghi chú"} · {formatMoney(b.amount)} · {walletName(`w:${b.walletId}`, book)} · {formatDayMonth(b.date)}</b>
          </p>
          <DraftCard draft={a.after} index={0} wallets={book.wallets.filter((w) => !w.isArchived || w.id === b.walletId)} categories={book.categories} today={today} showErrors={showErrors}
            onChange={(patch) => set({ after: { ...a.after, ...patch } as SmartDraft })} />
        </>
      );
      break;
    }
  }

  return (
    <section aria-label={title} style={{ "--i": index } as CSSProperties}
      className={cn("stagger grid animate-rise gap-3.5 rounded-[22px] bg-white p-4 ring-1 ring-line shadow-[0_8px_24px_-18px_#0f172a40]", shortfall && "ring-2 ring-warn-fill/60", problem && "ring-2 ring-danger/60")}>
      <div className="flex items-center gap-2.5">
        <Sticker name={head.sticker} size={30} />
        <h4 className="min-w-0 flex-1 truncate font-semibold">{title}</h4>
        <button type="button" aria-label={`Bỏ việc ${title}`} onClick={onRemove}
          className="grid size-10 shrink-0 place-items-center rounded-xl text-mut hover:bg-danger-bg hover:text-danger">
          <Trash2 className="size-5" />
        </button>
      </div>
      {fields}
      {problem && !err("Nhập", "Chọn", "Đã có", "Hai ví", "Mục tiêu chỉ", "Khoản này chỉ", "Chưa thấy") && <p role="alert" className="text-sm text-danger">{problem}</p>}
      {shortfall && <ShortfallNote shortfall={shortfall} />}
    </section>
  );
}
