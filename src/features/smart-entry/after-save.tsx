"use client";
import { Pencil, Trash2, Undo2 } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { CategoryTile } from "@/components/category-icon";
import { ConfirmDialog, useShortfallGuard } from "@/components/shortfall";
import { Sticker } from "@/components/sticker";
import { Button, TextButton } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { findShortfalls } from "@/lib/shortfall";
import type { CategoryDto, SmartDraft, WalletDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { DraftCard } from "./draft-card";
import { draftProblem } from "./drafts";

type Item = { id: number; draft: SmartDraft };

/**
 * Một việc khác làm cùng lần lưu (khoản nợ khi chia tiền, ví mới khi nói để điều khiển...): hiện một dòng, hoàn tác bằng undo.
 * outflows: tiền ra khỏi ví (âm là tiền vào) để tính số dư sau khi lưu. before: làm trước các giao dịch (ví dụ tạo ví), nên hoàn tác sau cùng.
 */
export type Extra = {
  key: string;
  tile: ReactNode;
  title: string;
  sub: string;
  amount?: { value: number; className: string; sign?: "+" | "−" };
  outflows: { walletId: number; amount: number }[];
  undo: () => Promise<unknown>;
  before?: boolean;
};
type BeginOptions = {
  /** Câu báo thêm, ví dụ ảnh hóa đơn đã vào Lưu trữ. */
  note?: string;
  heading?: string;
  /** Tên dòng thay cho ghi chú, ví dụ "Phần của bạn" khi chia tiền; ghi chú chuyển xuống dòng dưới. */
  label?: string;
  extras?: Extra[];
  /** Những gì bị bỏ khi hoàn tác, ví dụ "khoản chi và 2 khoản nợ". */
  undoWhat?: string;
  /** Đã lưu kèm ảnh hóa đơn: xóa khoản thì ảnh cũng mất. */
  photo?: boolean;
  /** Câu tả hoàn tác thay cho "… sẽ bị xóa", ví dụ khi có việc sửa khoản cũ (hoàn tác là trả lại như trước). */
  undoText?: string;
};
type Options = {
  source: "voice" | "ocr";
  wallets: WalletDto[];
  categories: CategoryDto[];
  today: string;
  /** Hoàn tác xong: trả lại các khoản vừa bỏ để người dùng sửa rồi lưu lần nữa. */
  onUndone: (drafts: SmartDraft[]) => void;
  onClose: () => void;
};

/** Tiền ra khỏi ví của một khoản: chi là dương, thu là âm. */
const outOf = (d: SmartDraft) => (d.type === "expense" ? d.amount : -d.amount);
const bodyOf = ({ type, amount, note, categoryId, walletId, date, icon }: SmartDraft) => ({ type, amount, note, categoryId, walletId, date, icon });
const listNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} và ${names[names.length - 1]}` : names[0] ?? "");

/**
 * Màn "Đã lưu" sau khi lưu từ giọng nói hay hóa đơn: hiện lại các khoản vừa lưu và số dư ví trước, sau.
 * Mỗi khoản sửa hoặc xóa được ngay trong hộp; Hoàn tác bỏ cả lần vừa lưu (kèm ảnh hóa đơn) rồi quay về bản nháp.
 * Trả về tiêu đề, phần thân, chân hộp và hộp hỏi lại để tấm đang mở dùng luôn, không mở tấm mới.
 */
export function useAfterSave({ source, wallets, categories, today, onUndone, onClose }: Options) {
  const [saved, setSaved] = useState<({ items: Item[]; extras: Extra[]; before: Map<number, number> } & Omit<BeginOptions, "extras">) | null>(null);
  const [editing, setEditing] = useState<Item | null>(null);
  const [checked, setChecked] = useState(false);
  const [asking, setAsking] = useState<"undo" | "remove" | null>(null);
  const shortGuard = useShortfallGuard();
  /** Những gì đã hoàn tác xong, để bấm lại sau khi lỗi giữa chừng không xóa lại cái đã xóa. */
  const undone = useRef(new Set<string>());

  const nameOf = (id: number | null) => wallets.find((w) => w.id === id)?.name ?? "ví";
  const items = saved?.items ?? [];
  const extras = saved?.extras ?? [];
  const reset = () => {
    setSaved(null);
    setEditing(null);
    setAsking(null);
  };

  // Trả lại đúng khoản vừa gửi để cập nhật danh sách, không dựa vào state lúc bấm.
  const update = useAction((item: Item) => api.put(`/transactions/${item.id}`, bodyOf(item.draft)).then(() => item), {
    done: "Đã lưu thay đổi",
    onDone: (item) => {
      setSaved((s) => s && { ...s, items: s.items.map((i) => (i.id === item.id ? item : i)) });
      setEditing(null);
    },
  });
  const remove = useAction((id: number) => api.delete(`/transactions/${id}`).then(() => id), {
    done: "Đã xóa khoản này",
    onDone: (id) => {
      const left = items.filter((i) => i.id !== id);
      setEditing(null);
      setAsking(null);
      if (left.length || extras.length) setSaved((s) => s && { ...s, items: left });
      else onClose();
    },
  });
  // Bỏ theo thứ tự ngược lúc làm: việc làm sau giao dịch, rồi giao dịch, rồi việc làm trước (ví mới có giao dịch thì phải xóa giao dịch trước).
  const undo = useAction(async () => {
    const step = async (key: string, run: () => Promise<unknown>) => {
      if (undone.current.has(key)) return;
      await run();
      undone.current.add(key);
    };
    for (const e of extras.filter((x) => !x.before).reverse()) await step(e.key, e.undo);
    await Promise.all(items.map((i) => step(`t${i.id}`, () => api.delete(`/transactions/${i.id}`))));
    for (const e of extras.filter((x) => x.before).reverse()) await step(e.key, e.undo);
  }, {
    done: saved?.undoWhat ? `Đã bỏ ${saved.undoWhat}` : items.length > 1 ? `Đã bỏ ${items.length} khoản vừa lưu` : "Đã bỏ khoản vừa lưu",
    onDone: () => {
      const drafts = items.map((i) => i.draft);
      reset();
      onUndone(drafts);
    },
  });

  /** Gọi ngay khi lưu xong, lúc danh sách ví còn là số dư trước khi lưu. */
  const begin = (ids: number[], drafts: SmartDraft[], { extras = [], ...rest }: BeginOptions = {}) => {
    undone.current = new Set();
    setSaved({ items: ids.map((id, i) => ({ id, draft: drafts[i] })), extras, before: new Map(wallets.map((w) => [w.id, w.balance])), ...rest });
    setChecked(false);
  };

  if (!saved) return { active: false as const, begin };

  const usable = wallets.filter((w) => !w.isArchived || items.some((i) => i.draft.walletId === w.id));
  let title: string;
  let body;
  let footer;
  if (editing) {
    const original = items.find((i) => i.id === editing.id)!.draft;
    const touched = [...new Set([original.walletId, editing.draft.walletId])];
    // Số dư hiện tại đã gồm khoản cũ: gỡ khoản cũ ra rồi tính khoản mới.
    const after = (w: WalletDto) => w.balance - (w.id === editing.draft.walletId ? outOf(editing.draft) : 0) + (w.id === original.walletId ? outOf(original) : 0);
    const shortfalls = findShortfalls([{ walletId: editing.draft.walletId, amount: outOf(editing.draft) }, { walletId: original.walletId, amount: -outOf(original) }], wallets);
    const trySave = () => {
      setChecked(true);
      if (!draftProblem(editing.draft)) shortGuard.guard(shortfalls, () => update.run(editing));
    };
    title = "Sửa khoản vừa lưu";
    body = (
      <div className="grid grid-cols-1 gap-4 pt-1">
        <p className="text-[15px] text-mut">Sửa xong bấm Lưu thay đổi, số dư ví tự tính lại.</p>
        <DraftCard draft={editing.draft} index={0} wallets={usable} categories={categories} today={today} showErrors={checked}
          noteLabel={source === "ocr" ? "Nơi mua" : "Nội dung"} shortfall={shortfalls.find((s) => s.walletId === editing.draft.walletId)}
          onChange={(patch) => setEditing({ ...editing, draft: { ...editing.draft, ...patch } })} />
        <dl className="rounded-2xl bg-soft px-4 py-3">
          <dt className="mb-1 text-[13.5px] font-semibold text-mut">Sau khi lưu</dt>
          {wallets.filter((w) => touched.includes(w.id)).map((w) => (
            <dd key={w.id} className="flex justify-between gap-3 py-0.5 text-[15px]"><span className="text-mut">{w.name}</span><b className="tabular">{formatMoney(w.balance)} → {formatMoney(after(w))}</b></dd>
          ))}
        </dl>
        <Button variant="dangerGhost" className="justify-self-center" onClick={() => setAsking("remove")}><Trash2 aria-hidden />Xóa khoản này</Button>
      </div>
    );
    footer = (
      <div className="grid grid-cols-2 gap-2.5">
        <Button variant="ghost" onClick={() => setEditing(null)}>Quay lại</Button>
        <Button onClick={trySave} disabled={update.pending}>{update.pending ? "Đang lưu…" : "Lưu thay đổi"}</Button>
      </div>
    );
  } else {
    const one = items.length === 1 && !extras.length ? items[0].draft : null;
    const flows = [...items.map((i) => ({ walletId: i.draft.walletId, amount: outOf(i.draft) })), ...extras.flatMap((e) => e.outflows)];
    const touched = [...new Set(flows.map((f) => f.walletId))];
    const after = (id: number) => (saved.before.get(id) ?? 0) - flows.reduce((sum, f) => sum + (f.walletId === id ? f.amount : 0), 0);
    const total = items.length + extras.length;
    title = source === "ocr" ? "Đọc hóa đơn" : "Nói để ghi";
    body = (
      <div className="grid grid-cols-1 gap-4 pt-1">
        <div className="grid animate-pop justify-items-center gap-1 text-center">
          <Sticker name="ui-check" size={56} />
          <h3 className="text-[19px] font-semibold">{saved.heading ?? (one ? `Đã lưu khoản ${one.type === "income" ? "thu" : "chi"}` : `Đã lưu ${total} khoản`)}</h3>
          <p className="text-[14.5px] text-mut">{saved.note ?? "Số dư ví đã tính lại."} Có gì nhầm thì sửa ngay ở đây.</p>
        </div>
        <ul className="rounded-[20px] px-3.5 ring-1 ring-line">
          {items.map(({ id, draft }) => (
            <li key={id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
              <CategoryTile icon={draft.icon ?? categories.find((c) => c.id === draft.categoryId)?.icon ?? "tag"} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{saved.label ?? (draft.note || "Không ghi chú")}</p>
                <p className="truncate text-[13.5px] text-mut">{saved.label && draft.note ? `${draft.note} · ` : ""}{nameOf(draft.walletId)}</p>
              </div>
              <b className={`tabular shrink-0 text-[15px] ${draft.type === "income" ? "text-income" : "text-expense"}`}>{draft.type === "income" ? "+" : "−"}{formatMoney(draft.amount)}</b>
              <button type="button" onClick={() => { setChecked(false); setEditing({ id, draft }); }} aria-label={`Sửa ${draft.note || "khoản này"}`}
                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl bg-tint px-2.5 text-[14px] font-semibold text-strong hover:brightness-95">
                <Pencil aria-hidden className="size-4" />Sửa
              </button>
            </li>
          ))}
          {extras.map((e) => (
            <li key={e.key} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
              {e.tile}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{e.title}</p>
                <p className="truncate text-[13.5px] text-mut">{e.sub}</p>
              </div>
              {e.amount && <b className={`tabular shrink-0 text-[15px] ${e.amount.className}`}>{e.amount.sign}{formatMoney(e.amount.value)}</b>}
            </li>
          ))}
        </ul>
        <dl className="rounded-2xl bg-soft px-4 py-3">
          <dt className="mb-1 text-[13.5px] font-semibold text-mut">Số dư sau khi lưu</dt>
          {wallets.filter((w) => touched.includes(w.id)).map((w) => (
            <dd key={w.id} className="flex justify-between gap-3 py-0.5 text-[15px]"><span className="text-mut">{w.name}</span><b className="tabular">{formatMoney(saved.before.get(w.id) ?? 0)} → {formatMoney(after(w.id))}</b></dd>
          ))}
        </dl>
        <TextButton className="justify-self-center" onClick={() => setAsking("undo")}>
          <Undo2 aria-hidden />{saved.undoWhat ? `Hoàn tác, bỏ ${total > 1 ? "cả " : ""}${saved.undoWhat}` : total > 1 ? `Hoàn tác, bỏ cả ${total} khoản vừa lưu` : "Hoàn tác, bỏ khoản vừa lưu"}
        </TextButton>
      </div>
    );
    footer = <Button className="w-full" onClick={onClose}>Xong</Button>;
  }

  const all = items.length + extras.length;
  const walletNames = listNames([...new Set([...items.map((i) => i.draft.walletId), ...extras.flatMap((e) => e.outflows.map((f) => f.walletId))].map(nameOf))]);
  const undoList = [...items.map((i) => `${(saved?.label ?? i.draft.note) || "Khoản"} ${formatMoney(i.draft.amount)}`), ...extras.map((e) => (e.amount ? `${e.title} ${formatMoney(e.amount.value)}` : e.title))];
  const dialog = (
    <>
      {shortGuard.dialog}
      {asking === "undo" && (
        <ConfirmDialog danger title={saved?.undoWhat ? `Bỏ ${all > 1 ? "cả " : ""}${saved.undoWhat}?` : all > 1 ? `Bỏ cả ${all} khoản vừa lưu?` : "Bỏ khoản vừa lưu?"}
          confirm={undo.pending ? "Đang bỏ…" : saved?.undoText ? "Hoàn tác" : all > 1 ? `Bỏ ${all} khoản` : "Bỏ khoản này"} cancel="Giữ lại"
          onClose={() => setAsking(null)} onConfirm={() => undo.run()}>
          <p className="text-[15px] leading-relaxed">{saved?.undoText ?? `${listNames(undoList)} sẽ bị xóa. Số dư ${walletNames} tính lại như chưa ghi.`}</p>
          <p className="text-[14px] text-mut">{source === "ocr" ? `${saved?.photo ? "Ảnh hóa đơn vừa lưu cũng bị xóa. " : ""}Bản đọc hóa đơn vẫn còn để bạn sửa rồi lưu lại.` : "Câu bạn vừa nói vẫn còn, bạn sửa lại rồi lưu lần nữa."}</p>
        </ConfirmDialog>
      )}
      {asking === "remove" && editing && (
        <ConfirmDialog danger title="Xóa khoản này?" confirm={remove.pending ? "Đang xóa…" : "Xóa hẳn"} cancel="Giữ lại" onClose={() => setAsking(null)} onConfirm={() => remove.run(editing.id)}>
          <p className="text-[15px] leading-relaxed">{items.find((i) => i.id === editing.id)!.draft.note || "Khoản này"} sẽ bị xóa, số dư {nameOf(items.find((i) => i.id === editing.id)!.draft.walletId)} tính lại.{saved?.photo ? " Ảnh hóa đơn kèm theo cũng bị xóa." : ""}</p>
        </ConfirmDialog>
      )}
    </>
  );
  return { active: true as const, begin, title, body, footer, dialog };
}
