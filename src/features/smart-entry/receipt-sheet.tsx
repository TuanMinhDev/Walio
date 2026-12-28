"use client";
import { useMutation } from "@tanstack/react-query";
import { Camera, ImageUp, Keyboard, ScanLine, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useShortfallGuard } from "@/components/shortfall";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { useToday, useUser } from "@/components/user-provider";
import { api } from "@/lib/api";
import { formatDate, formatDayMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { canUse } from "@/lib/plans";
import { findShortfalls } from "@/lib/shortfall";
import { planSplit, shareNote, type SplitItem } from "@/lib/split";
import type { ReceiptResult, SmartDraft } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { OutOfCredit } from "../ai-plans/out-of-credit";
import { isOutOfCredit } from "../ai-plans/use-ai-plan";
import { PlanLock } from "../ai-plans/plan-lock";
import { useDebts } from "../debts/use-debts";
import { useCategories } from "../settings/use-categories";
import { useWallets } from "../wallets/use-wallets";
import { useAfterSave, type Extra } from "./after-save";
import { DraftCard } from "./draft-card";
import { draftProblem, fallbackCategory, outflowOf, saveDrafts, type SplitSave } from "./drafts";
import { shrinkImage } from "./image";
import { EMPTY_SPLIT, PayAsk, PersonAvatar, SplitBill, type SplitState } from "./split-bill";
import { useSmartStatus } from "./use-smart-status";
import { WalletAsk } from "./wallet-ask";

type Props = { file: File; onClose: () => void; onRetake: () => void; onPickOther: () => void };

/** Ảnh hóa đơn với vạch quét chạy lên xuống trong lúc AI đọc. */
function Preview({ url, scanning }: { url: string; scanning: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[360px] overflow-hidden rounded-[22px] bg-ink/90 p-2.5 shadow-[0_18px_40px_-24px_#0f172a]">
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tạm trên máy, không qua tối ưu ảnh của Next */}
      <img src={url} alt="Ảnh hóa đơn vừa chụp" className={scanning ? "max-h-[46dvh] w-full rounded-2xl object-contain opacity-80" : "max-h-48 w-full rounded-2xl object-contain"} />
      {scanning && (
        <span aria-hidden className="absolute inset-x-3 h-14 animate-scan bg-linear-to-b from-transparent via-glow/60 to-transparent">
          <i className="absolute inset-x-0 top-1/2 h-0.5 bg-glow shadow-[0_0_16px_4px_var(--glow)]" />
        </span>
      )}
    </div>
  );
}

/**
 * Đọc hóa đơn: thu nhỏ ảnh, gửi AI đọc, hiện bản nháp khoản chi kèm chỗ cần kiểm lại.
 * AI không đọc được thì vẫn giữ ảnh và để người dùng tự gõ số tiền. Lưu kèm ảnh (mặc định) thì ảnh được tải lên
 * Cloudinary của kho người dùng và hiện trong Lưu trữ cùng ảnh chụp món, ghi là Hóa đơn.
 * Hóa đơn không ghi cách trả nên hỏi ví (trừ khi chỉ có một ví); ví không đủ tiền thì báo và hỏi lại khi lưu.
 * Đọc xong hỏi bạn trả hết hay chia tiền: chia thì phần của bạn là khoản chi, phần người khác là khoản họ nợ bạn,
 * tất cả trả từ cùng một ví nên số dư ví trừ đủ cả hóa đơn.
 * Lưu xong hiện lại khoản vừa lưu để sửa hoặc hoàn tác.
 * Gói Plus không đọc bằng AI và không chia tiền: mời nâng gói, hoặc tự nhập số tiền mà vẫn giữ ảnh. Gói hết hạn thì không ghi được.
 */
export function ReceiptSheet({ file, onClose, onRetake, onPickOther }: Props) {
  const today = useToday();
  /** Gói của người dùng, khác với plan bên dưới là cách chia hóa đơn. */
  const member = useUser().plan;
  const locked = !canUse(member, "receipt");
  const canSplit = canUse(member, "split");
  const status = useSmartStatus();
  const wallets = useWallets();
  const categories = useCategories();
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [draft, setDraft] = useState<SmartDraft | null>(null);
  const [keep, setKeep] = useState(true);
  const [checked, setChecked] = useState(false);
  /** Ví chọn qua câu hỏi "trả bằng ví nào". */
  const [askPicked, setAskPicked] = useState<number | null>(null);
  const [askOpen, setAskOpen] = useState(true);
  /** Trả hết hay chia tiền; null là chưa chọn. */
  const [pay, setPay] = useState<"all" | "split" | null>(null);
  const [payOpen, setPayOpen] = useState(true);
  const [split, setSplit] = useState<SplitState>(EMPTY_SPLIT);
  const debts = useDebts();
  const sent = useRef<File | null>(null);
  /** Hết lượt AI mà người dùng chọn tự nhập: thôi hiện thẻ Hết lượt, vào phần nhập tay như khi AI không đọc được. */
  const [manual, setManual] = useState(false);

  const read = useMutation({
    mutationFn: (blob: Blob) => {
      const form = new FormData();
      form.set("image", blob, "hoa-don.jpg");
      return api.upload<ReceiptResult>("/smart/receipt", form);
    },
    onSuccess: (result) => setDraft(result.draft),
  });

  useEffect(() => {
    if (sent.current === file) return;
    sent.current = file;
    let url = "";
    void shrinkImage(file).then((blob) => {
      url = URL.createObjectURL(blob);
      setImage({ blob, url });
      // Ảnh mới thì hỏi lại từ đầu. Không chia tiền được thì coi như trả hết, không hỏi.
      setPay(canSplit ? null : "all");
      setPayOpen(true);
      setSplit(EMPTY_SPLIT);
      setAskPicked(null);
      setAskOpen(true);
      setManual((was) => locked && was);
      if (!locked) read.mutate(blob);
    });
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const canKeep = status.data?.images === true;
  const active = wallets.data?.filter((w) => !w.isArchived) ?? [];
  // AI không đọc được (lỗi, hay chưa có khóa): vẫn giữ ảnh, người dùng tự gõ số tiền rồi lưu, ảnh vẫn vào Lưu trữ.
  const failed = status.data?.ai === false || read.isError || (locked && manual);
  const blank: SmartDraft | null = categories.data && wallets.data
    ? { type: "expense", amount: 0, note: "", date: today, categoryId: fallbackCategory(categories.data, "expense"), walletId: active.length === 1 ? active[0].id : null, icon: null }
    : null;
  const current = draft ?? (failed ? blank : null);
  const keeping = Boolean(image) && keep && canKeep;
  const splitting = pay === "split";
  const result = read.data;
  const splitItems: SplitItem[] = (result?.items ?? []).flatMap((i) => (i.amount ? [{ name: i.name, amount: i.amount }] : []));
  const planned = planSplit({ total: current?.amount ?? 0, ...split, items: splitItems });
  const plan = current?.type === "income" ? { ...planned, problem: "Chia tiền chỉ dùng cho khoản chi, bạn đổi lại Loại là Khoản chi" } : planned;
  const count = (split.me ? 1 : 0) + split.others.length;
  const suggestions = [...new Map((debts.data?.items ?? []).map((d) => [d.person.toLocaleLowerCase("vi"), d.person])).values()];
  const categoryName = categories.data?.find((c) => c.id === current?.categoryId)?.name ?? "Khác";
  // Chia tiền: phần của bạn (nếu có) là khoản chi ghi chú nơi mua, các phần khác là khoản cho vay từ cùng ví.
  const mineDraft = current && splitting && plan.mine > 0 ? { ...current, amount: plan.mine, note: `${current.note.trim() || "Hóa đơn"} (phần của bạn)`.slice(0, 255) } : null;
  const toSave = current ? (splitting ? (mineDraft ? [mineDraft] : []) : [current]) : [];
  const withPhoto = keeping && toSave.length > 0;

  const after = useAfterSave({
    source: "ocr", wallets: wallets.data ?? [], categories: categories.data ?? [], today, onClose,
    // Chia tiền thì giữ nguyên hóa đơn đang đọc (tổng tiền, ghi chú gốc), không lấy lại phần của bạn.
    onUndone: ([back]) => {
      if (back && !splitting) setDraft(back);
      setChecked(false);
    },
  });
  const save = useAction(() => {
    const splitInput: SplitSave | undefined = splitting ? {
      walletId: current!.walletId!, date: current!.date, dueDate: split.dueDate || null,
      people: plan.others.map((s) => ({ person: s.person, amount: s.amount, note: shareNote(current!.note, current!.date, s, count, split.mode) })),
    } : undefined;
    return saveDrafts("ocr", toSave, image ? { blob: image.blob, keep: withPhoto } : undefined, splitInput);
  }, {
    onDone: (saved) => {
      const where = "Khoản nợ nằm ở mục Khoản nợ, phần Người khác nợ tôi.";
      if (!splitting) return after.begin(saved.ids, toSave, { note: withPhoto ? "Ảnh hóa đơn nằm trong Lưu trữ." : undefined, photo: withPhoto });
      const walletId = current!.walletId!;
      const extras: Extra[] = plan.others.map((s, i) => {
        const id = saved.debtIds[i];
        const what = split.mode === "items" && s.items.length ? s.items.join(", ") : `${current!.note.trim() || "Hóa đơn"}, chia ${count}`;
        return {
          key: `debt${id}`,
          tile: <PersonAvatar name={s.person} />,
          title: `${s.person} nợ bạn`,
          sub: `${what} · ${formatDayMonth(current!.date)}${split.dueDate ? ` · hẹn trả ${formatDate(split.dueDate)}` : ""}`,
          amount: { value: s.amount, className: "text-good" },
          outflows: [{ walletId, amount: s.amount }],
          undo: () => api.delete(`/debts/${id}`),
        };
      });
      const people = `${extras.length} khoản nợ`;
      after.begin(saved.ids, toSave, {
        heading: split.me ? `Đã lưu hóa đơn chia ${count}` : `Đã ghi ${extras.length} người nợ bạn`,
        label: "Phần của bạn",
        note: withPhoto ? `Ảnh hóa đơn nằm trong Lưu trữ. ${where}` : where,
        extras,
        undoWhat: toSave.length ? `khoản chi và ${people}` : people,
        photo: withPhoto,
      });
    },
  });
  const shortGuard = useShortfallGuard();
  // Chia tiền vẫn trả cả hóa đơn từ một ví: so số dư với tổng hóa đơn.
  const shortfalls = current ? findShortfalls([outflowOf(current)], active) : [];
  const trySave = () => {
    setChecked(true);
    if (current && !draftProblem(current) && !(splitting && plan.problem)) shortGuard.guard(shortfalls, () => save.run());
  };
  const payAsk = current && canSplit ? (
    <PayAsk value={pay} open={payOpen} total={current.amount} onReopen={() => setPayOpen(true)}
      onPick={(v) => { setPay(v); setPayOpen(false); setChecked(false); }} />
  ) : null;
  const splitPanel = splitting && current ? (
    <SplitBill value={split} onChange={setSplit} total={current.amount} items={splitItems} suggestions={suggestions} plan={plan}
      date={current.date} categoryName={categoryName} showErrors={checked} />
  ) : null;
  const ask = current && pay && (current.walletId === null || askPicked !== null) ? (
    <WalletAsk asked={[current]} total={1} wallets={active} picked={active.find((w) => w.id === current.walletId) ?? null} open={askOpen || current.walletId === null}
      title={splitting ? "Bạn đã trả cả hóa đơn bằng ví nào?" : "Hóa đơn này trả bằng ví nào?"} onReopen={() => setAskOpen(true)}
      onPick={(walletId) => { setDraft({ ...current, walletId }); setAskPicked(walletId); setAskOpen(false); }} />
  ) : null;

  const retake = (
    <div className="flex flex-wrap justify-center gap-2.5">
      <Button size="sm" variant="ghost" onClick={onRetake}><Camera aria-hidden />Chụp lại</Button>
      <Button size="sm" variant="ghost" onClick={onPickOther}><ImageUp aria-hidden />Chọn ảnh khác</Button>
    </div>
  );
  const card = current && wallets.data && categories.data && (
    <DraftCard draft={current} index={0} wallets={active} categories={categories.data} today={today}
      showErrors={checked} noteLabel="Nơi mua" onChange={(patch) => setDraft({ ...current, ...patch })} shortfall={shortfalls[0]} />
  );
  const keepBox = canKeep && splitting && !split.me ? (
    <p className="text-[14.5px] text-mut">Bạn không có phần trong hóa đơn nên không có khoản chi để gắn ảnh, ảnh hóa đơn không được lưu.</p>
  ) : canKeep ? (
    <label className="flex items-center gap-3 font-medium">
      <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="size-5 accent-primary" />Lưu ảnh hóa đơn vào Lưu trữ
    </label>
  ) : (
    <p className="text-[14.5px] text-mut">Chưa lưu ảnh được vì chưa có Cloudinary. Giao dịch vẫn lưu bình thường.</p>
  );
  const noCredit = isOutOfCredit(read.error) && !manual;
  let body;
  if (!member.active) {
    body = <PlanLock onClose={onClose} />;
  } else if (locked && !manual) {
    body = <PlanLock feature="receipt" onClose={onClose}><Button variant="ghost" onClick={() => setManual(true)}><Keyboard aria-hidden />Tự nhập số tiền, vẫn giữ ảnh</Button></PlanLock>;
  } else if (noCredit) {
    body = <OutOfCredit onClose={onClose} onManual={() => setManual(true)} />;
  } else if (failed) {
    const why = locked ? "Gói Plus chưa có đọc hóa đơn bằng AI" : read.error?.message ?? status.data?.aiMessage ?? "AI chưa đọc được hóa đơn";
    body = (
      <div className="grid grid-cols-1 gap-4 pt-1">
        {image && <Preview url={image.url} scanning={false} />}
        {retake}
        <p className="flex gap-2.5 rounded-2xl bg-warn-bg px-4 py-3 text-[15px] text-warn">
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>{why.replace(/\.?$/, ".")} Bạn tự nhập số tiền bên dưới{canKeep ? ", ảnh hóa đơn vẫn được lưu vào Lưu trữ" : ""}.</span>
        </p>
        {payAsk}
        {ask}
        {card}
        {splitPanel}
        {keepBox}
      </div>
    );
  } else if (!result || !draft) {
    body = (
      <div className="grid gap-4 py-2" role="status">
        {image ? <Preview url={image.url} scanning /> : <span className="mx-auto h-72 w-full max-w-[360px] animate-pulse rounded-[22px] bg-soft" />}
        <p className="flex items-center justify-center gap-2 font-semibold text-strong"><ScanLine aria-hidden className="size-5 animate-pulse" />AI đang đọc hóa đơn…</p>
      </div>
    );
  } else {
    body = (
      <div className="grid grid-cols-1 gap-4 pt-1">
        {image && <Preview url={image.url} scanning={false} />}
        {retake}
        <h3 className="font-semibold">Kiểm tra trước khi lưu{result.merchant && <span className="font-normal text-mut"> · {result.merchant}</span>}</h3>
        {result.warnings.map((w) => (
          <p key={w} className="flex animate-pop gap-2.5 rounded-2xl bg-warn-bg px-4 py-3 text-[15px] text-warn"><TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />{w}</p>
        ))}
        {payAsk}
        {ask}
        {card}
        {splitPanel}
        {result.items.length > 0 && !(splitting && split.mode === "items") && (
          <details className="group rounded-2xl bg-soft px-4 py-3">
            <summary className="font-semibold">{result.items.length} mặt hàng đọc được</summary>
            <ul className="mt-2 divide-y divide-line text-[15px]">
              {result.items.map((item, i) => (
                <li key={i} className="flex justify-between gap-3 py-1.5"><span className="min-w-0 wrap-anywhere">{item.name}</span><span className="tabular shrink-0">{item.amount === null ? "?" : formatMoney(item.amount)}</span></li>
              ))}
            </ul>
          </details>
        )}
        {keepBox}
      </div>
    );
  }

  if (after.active) {
    return (
      <ActionSheet title={after.title} onClose={onClose} footer={after.footer}>
        {after.body}
        {after.dialog}
      </ActionSheet>
    );
  }

  let label;
  if (save.pending) label = "Đang lưu…";
  else if (!pay) label = "Chọn một cách để tiếp";
  else if (!current?.walletId) label = "Chọn ví để lưu";
  else if (splitting) {
    const owe = `${plan.others.length || split.others.length} người nợ bạn`;
    label = plan.problem ? "Lưu hóa đơn chia tiền" : plan.mine > 0 ? `Lưu: chi ${formatMoney(plan.mine)}, ${owe}` : `Lưu: ${owe}`;
  } else label = current.amount ? `Lưu khoản ${current.type === "income" ? "thu" : "chi"} ${formatMoney(current.amount)}` : "Lưu khoản chi";
  const footer = current && (result || failed) && !noCredit && member.active && !(locked && !manual) ? (
    <Button className="w-full" onClick={trySave} disabled={save.pending || !wallets.data || !pay || !current.walletId}>{label}</Button>
  ) : undefined;

  return (
    <ActionSheet title={splitting ? "Chia tiền hóa đơn" : "Đọc hóa đơn"} onClose={onClose} footer={footer}>
      {body}
      {save.fieldError && <p role="alert" className="mt-4 rounded-2xl bg-danger-bg px-4 py-3 text-[15px] text-danger">{save.fieldError}</p>}
      {shortGuard.dialog}
    </ActionSheet>
  );
}
