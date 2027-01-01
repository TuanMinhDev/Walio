"use client";
import { useMutation } from "@tanstack/react-query";
import { Keyboard, Lock, Mic, Pencil, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useShortfallGuard } from "@/components/shortfall";
import { Sticker } from "@/components/sticker";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button, ButtonLink, TextButton } from "@/components/ui/button";
import { useToday, useUser } from "@/components/user-provider";
import { AI_PLAN_PATH } from "@/lib/ai-plans";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { findShortfalls } from "@/lib/shortfall";
import type { VoiceResult, VoiceTurn, WalletDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { useDebts } from "../debts/use-debts";
import { useGoals } from "../goals/use-goals";
import { useCategories } from "../settings/use-categories";
import { useWallets } from "../wallets/use-wallets";
import { ActionCard } from "./action-card";
import { useAfterSave, type Extra } from "./after-save";
import { DraftCard } from "./draft-card";
import { draftProblem, outflowOf, withKeys, type EditDraft } from "./drafts";
import { SpeakGuide, TipCard, WalletNudge } from "./speak-tips";
import { PersonAvatar } from "./split-bill";
import { useListen, type Heard, type ListenMode } from "./use-listen";
import { useSmartStatus } from "./use-smart-status";
import { OutOfCredit } from "../ai-plans/out-of-credit";
import { isOutOfCredit, isPlanBlocked } from "../ai-plans/use-ai-plan";
import { PlanLock } from "../ai-plans/plan-lock";
import { actionKeys, actionOutflows, actionProblem, prepare, runVoice, type Book, type DoneStep, type EditAction } from "./voice-actions";
import { Bubble, VoiceChat } from "./voice-chat";
import { WalletAsk } from "./wallet-ask";

const PLACEHOLDER = "Ăn trưa 45 nghìn, cà phê 30 nghìn";
const listNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} và ${names[names.length - 1]}` : names[0] ?? "");

/** Dòng một việc đã làm ở màn Đã làm: khoản nợ hiện chữ cái đầu tên người, việc khác hiện hình dán. */
const STEP_STICKERS: Record<DoneStep["kind"], string> = {
  wallet: "ui-bank", transfer: "ui-transfer", topup: "ui-cash", goal: "ui-target", goalEntry: "ui-target", debt: "ui-handshake", payment: "ui-handshake", edit: "ui-memo",
};
const toExtra = (step: DoneStep): Extra => ({
  key: step.key, title: step.title, sub: step.sub, outflows: step.outflows, undo: step.undo, before: step.before,
  tile: step.person ? <PersonAvatar name={step.person} /> : <span className="grid size-[42px] shrink-0 place-items-center rounded-[14px] bg-soft"><Sticker name={STEP_STICKERS[step.kind]} size={26} /></span>,
});

/** Sóng âm nhảy khi đang nghe. */
function Bars() {
  return (
    <span aria-hidden className="flex h-7 items-center gap-1">
      {[0.5, 0.9, 0.65, 1, 0.75, 0.45, 0.85].map((h, i) => (
        <i key={i} className="w-1.5 origin-center animate-wave rounded-full bg-primary" style={{ height: `${h * 100}%`, animationDelay: `${i * 90}ms` }} />
      ))}
    </span>
  );
}

const LISTEN_HINT: Record<ListenMode, string> = { speech: "Mời bạn nói…", opening: "Đang mở micro, chờ chút nhé…", record: "Mời bạn nói, nói xong bấm Xong" };

type ListeningProps = { text: string; mode: ListenMode; wallets: WalletDto[]; onStop: () => void; onType: () => void; onGuide: () => void; tips?: boolean };

function Listening({ text, mode, wallets, onStop, onType, onGuide, tips = true }: ListeningProps) {
  return (
    <div className="grid justify-items-center gap-5 py-4 text-center">
      <button type="button" onClick={onStop} aria-label="Nói xong" className="relative grid size-28 place-items-center">
        <span aria-hidden className="absolute inset-0 animate-ping-soft rounded-full bg-primary/30" />
        <span aria-hidden className="absolute inset-0 animate-ping-soft rounded-full bg-primary/20 [animation-delay:.6s]" />
        <span className="relative grid size-24 place-items-center rounded-full bg-linear-to-br from-primary to-hero-2 text-white shadow-[0_14px_30px_-10px_var(--primary)]">
          <Mic className="size-10" />
        </span>
      </button>
      <Bars />
      <p className="min-h-[3.2em] max-w-[26em] text-[19px] leading-snug font-medium text-balance" aria-live="polite">
        {text ? `“${text}”` : LISTEN_HINT[mode]}
      </p>
      {!text && tips && <TipCard wallets={wallets} onMore={onGuide} />}
      <div className="flex flex-wrap justify-center gap-2.5">
        <Button onClick={onStop}>Xong</Button>
        <Button variant="ghost" onClick={onType}><Keyboard aria-hidden />Gõ câu thay</Button>
      </div>
    </div>
  );
}

function Thinking({ text }: { text: string }) {
  return (
    <div className="grid gap-4 py-3" role="status">
      {text && <p className="text-[17px] font-medium">“{text}”</p>}
      <p className="flex items-center gap-2 font-semibold text-strong"><Sparkles aria-hidden className="size-5 animate-pulse" />AI đang đọc câu của bạn…</p>
      {[0, 1].map((i) => (
        <span key={i} className="h-36 animate-shimmer rounded-[22px] bg-[linear-gradient(90deg,var(--soft)_25%,var(--tint)_50%,var(--soft)_75%)] bg-[length:200%_100%]" />
      ))}
    </div>
  );
}

/**
 * Nói để ghi: bật micro ngay khi mở. Nghe xong, câu nghe được hiện ra để sửa; bấm Chốt mới gửi cho AI đọc,
 * nên câu nghe sai không tốn lượt AI. AI đưa ra các khoản thu chi và các việc khác (tạo ví, chuyển tiền, mục tiêu, khoản nợ,
 * sửa khoản đã ghi) thành từng thẻ sửa được; bấm Làm mới thật sự làm. AI chưa rõ thì hỏi lại trong khung trò chuyện (VoiceChat).
 * Máy phải ghi âm (trình duyệt không tự nghe ra chữ) thì AI nghe luôn, sửa câu ở bước kết quả.
 * Câu nói không nhắc ví thì hỏi ví (WalletAsk); ví không đủ tiền thì báo dưới ô ví và hỏi lại khi làm.
 * Làm xong không đóng ngay mà hiện các việc vừa làm để sửa hoặc hoàn tác cả lần (useAfterSave).
 */
export function VoiceSheet({ onClose }: { onClose: () => void }) {
  const today = useToday();
  const status = useSmartStatus();
  const wallets = useWallets();
  const categories = useCategories();
  const goals = useGoals();
  const debts = useDebts();
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  /** Ô chữ đang chứa câu vừa nghe được (chờ chốt), không phải câu tự gõ từ đầu. */
  const [heardText, setHeardText] = useState(false);
  const [drafts, setDrafts] = useState<EditDraft[] | null>(null);
  /** Các việc ngoài khoản thu chi, đi cùng drafts. */
  const [actions, setActions] = useState<EditAction[]>([]);
  /** AI đang hỏi lại: các lượt đã trao đổi và câu trả lời gợi ý. */
  const [chat, setChat] = useState<{ turns: VoiceTurn[]; options: string[] } | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState<string | null>(null);
  /** Cuộc trao đổi đã xong, hiện lại phía trên các việc AI đưa ra. */
  const [thread, setThread] = useState<VoiceTurn[]>([]);
  const [checked, setChecked] = useState(false);
  /** Các khoản AI không thấy nhắc ví, đang chờ người dùng chọn ví. */
  const [askKeys, setAskKeys] = useState<string[]>([]);
  const [askWallet, setAskWallet] = useState<number | null>(null);
  const [askOpen, setAskOpen] = useState(true);
  /** Đang xem hướng dẫn cách nói, mở từ lúc nghe hay lúc gõ. */
  const [guide, setGuide] = useState<"listen" | "type" | null>(null);
  const usable = wallets.data?.filter((w) => !w.isArchived) ?? [];

  const parse = useMutation({
    mutationFn: ({ heard, history = [] }: { heard: Heard; history?: VoiceTurn[] }) =>
      "text" in heard ? api.post<VoiceResult>("/smart/voice", { text: heard.text, history }) : api.upload<VoiceResult>("/smart/voice/audio", form(heard.audio, history)),
    onError: () => setSending(null),
    onSuccess: (result, { heard, history = [] }) => {
      const said: VoiceTurn = { role: "user", text: "text" in heard ? heard.text : result.transcript || "(đoạn ghi âm)" };
      setSending(null);
      setReply("");
      if (result.ask) {
        setChat({ turns: [...history, said, { role: "ai", text: result.ask.question }], options: result.ask.options });
        setDrafts(null);
        setActions([]);
        return;
      }
      setChat(null);
      setThread(history.length ? [...history, said] : []);
      // Chỉ có một ví thì không hỏi, điền luôn ví đó.
      const only = usable.length === 1 ? usable[0].id : null;
      const next = withKeys(result.drafts).map((d) => (d.walletId === null && only ? { ...d, walletId: only } : d));
      setDrafts(next);
      setActions(actionKeys(prepare(result.actions, usable)));
      setAskKeys(next.filter((d) => d.walletId === null).map((d) => d.key));
      setAskWallet(null);
      setAskOpen(true);
      setChecked(false);
    },
  });
  const edit = (text: string, fromSpeech: boolean) => {
    setTyped(text);
    setHeardText(fromSpeech);
    setTyping(true);
  };
  /** Gửi câu trả lời cho AI đang hỏi lại, kèm các lượt trước. */
  const answer = (heard: Heard) => {
    if (!chat) return;
    setSending("text" in heard ? heard.text : "(đoạn ghi âm)");
    parse.mutate({ heard, history: chat.turns });
  };
  // Đang trò chuyện thì chữ nghe được vào ô trả lời (bấm Gửi mới gửi), đoạn ghi âm thì gửi luôn.
  const listen = useListen((heard) => {
    if (chat) return "text" in heard ? setReply(heard.text) : answer(heard);
    return "text" in heard ? edit(heard.text, true) : parse.mutate({ heard });
  });
  const aiOff = status.data?.ai === false;
  /** Gói hết hạn: không ghi được gì, không bật micro. */
  const expired = !useUser().plan.active;
  /** Hết lượt AI: không bật micro, hiện thẻ Hết lượt. Gửi câu mà máy chủ báo hết lượt (402) cũng vậy. */
  const noCredit = status.data?.credit?.out === true;
  const outNow = noCredit || isOutOfCredit(parse.error);
  const started = useRef(false);

  // Mở tấm là bật micro luôn, một lần. AI chưa sẵn sàng hay hết lượt thì tắt micro và mời nhập tay.
  useEffect(() => {
    if (aiOff || noCredit || expired) {
      listen.cancel();
      return;
    }
    if (started.current) return;
    started.current = true;
    listen.start();
    return () => {
      started.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiOff, noCredit, expired]);

  const restart = () => {
    setDrafts(null);
    setActions([]);
    setChat(null);
    setThread([]);
    setReply("");
    setSending(null);
    setAskKeys([]);
    setTyping(false);
    setGuide(null);
    parse.reset();
    listen.start();
  };
  const openGuide = () => {
    if (listen.state === "listening") listen.cancel();
    setGuide(typing ? "type" : "listen");
  };
  const closeGuide = () => (guide === "listen" ? restart() : setGuide(null));
  const typeInstead = () => {
    listen.cancel();
    edit(listen.text, false);
  };

  const after = useAfterSave({
    source: "voice", wallets: wallets.data ?? [], categories: categories.data ?? [], today, onClose,
    // Hoàn tác xong quay về bản nháp, ví đã chọn giữ nguyên.
    onUndone: (back) => {
      setDrafts(withKeys(back));
      setAskKeys([]);
      setChecked(false);
    },
  });
  const book: Book = { wallets: wallets.data ?? [], goals: goals.data?.items ?? [], debts: debts.data?.items ?? [], categories: categories.data ?? [], actions };
  const count = (drafts?.length ?? 0) + actions.length;
  const save = useAction(() => runVoice(drafts ?? [], actions, book), {
    onDone: ({ ids, steps }) => {
      if (!actions.length) return after.begin(ids, drafts ?? []);
      const what = [...(drafts ?? []).map((d) => `${d.note || "khoản"} ${formatMoney(d.amount)}`), ...steps.map((s) => s.title.replace(/^Đã /, ""))];
      after.begin(ids, drafts ?? [], {
        heading: `Đã làm ${count} việc`,
        extras: steps.map(toExtra),
        undoWhat: count > 1 ? `${count} việc vừa làm` : "việc vừa làm",
        undoText: `${count > 1 ? `Hoàn lại cả ${count} việc` : "Hoàn lại việc"}: ${listNames(what)}. Số dư ví tính lại như chưa làm.`,
      });
    },
  });
  const shortGuard = useShortfallGuard();
  const total = drafts?.reduce((sum, d) => sum + (d.type === "expense" ? d.amount : 0), 0) ?? 0;
  const shortfalls = drafts ? findShortfalls([...drafts.map(outflowOf), ...actions.flatMap((a) => actionOutflows(a, book))], usable) : [];
  /** Ví bị trừ tiền của một việc (dòng ra đầu tiên), để báo ví không đủ ngay trên thẻ. */
  const shortOf = (a: EditAction) => {
    const out = actionOutflows(a, book).find((f) => f.amount > 0);
    return out ? shortfalls.find((s) => s.walletId === out.walletId) : undefined;
  };
  const noWallet = drafts?.some((d) => !d.walletId) ?? false;
  const asked = drafts?.filter((d) => askKeys.includes(d.key)) ?? [];
  const pickWallet = (walletId: number) => {
    setDrafts(drafts!.map((d) => (askKeys.includes(d.key) ? { ...d, walletId } : d)));
    setAskWallet(walletId);
    setAskOpen(false);
  };
  const trySave = () => {
    setChecked(true);
    if (count && (drafts ?? []).every((d) => !draftProblem(d)) && actions.every((a) => !actionProblem(a, book))) shortGuard.guard(shortfalls, () => save.run());
  };

  if (after.active) {
    return (
      <ActionSheet title={after.title} onClose={onClose} footer={after.footer}>
        {after.body}
        {after.dialog}
      </ActionSheet>
    );
  }

  const transcript = parse.data?.transcript || listen.text;
  let body;
  if (expired) {
    body = <PlanLock onClose={onClose} />;
  } else if (aiOff) {
    body = (
      <div className="grid gap-4 py-2">
        <p className="rounded-2xl bg-warn-bg px-4 py-3 text-warn">{status.data?.aiMessage}. Trong lúc chờ, bạn nhập tay nhé.</p>
        <ButtonLink href="/giao-dich/them" onClick={onClose}><Keyboard aria-hidden />Nhập tay</ButtonLink>
      </div>
    );
  } else if (outNow) {
    body = <OutOfCredit onClose={onClose} />;
  } else if (guide) {
    body = <SpeakGuide wallets={usable} />;
  } else if (typing) {
    body = (
      <form className="grid gap-3 py-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim().length > 1) { setTyping(false); setThread([]); parse.mutate({ heard: { text: typed.trim() } }); } }}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <label htmlFor="voice-typed" className="text-[14.5px] font-medium text-mut">
            {heardText ? "Bạn vừa nói thế này. Chưa đúng chỗ nào thì sửa, rồi bấm Chốt." : "Gõ như khi nói, nhiều khoản cách nhau bằng dấu phẩy"}
          </label>
          <TextButton onClick={openGuide}>Xem cách nói</TextButton>
        </div>
        <textarea id="voice-typed" autoFocus={!heardText} rows={heardText ? 4 : 3} maxLength={500} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={PLACEHOLDER}
          className="w-full rounded-2xl border-[1.5px] border-field bg-white px-4 py-3 text-[17px] placeholder:text-[#7d8c8f]" />
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" disabled={typed.trim().length < 2}><Sparkles aria-hidden />Chốt, để AI hiểu</Button>
          <Button variant="ghost" onClick={restart}><Mic aria-hidden />{heardText ? "Nói lại" : "Nói thay"}</Button>
          {drafts && <Button variant="ghost" onClick={() => setTyping(false)}>Giữ kết quả cũ</Button>}
        </div>
        <p className="flex gap-2 rounded-2xl bg-good-bg px-3.5 py-2.5 text-[14px] leading-snug text-good">
          <Lock aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>Chưa làm gì cả. Bấm Chốt thì AI chỉ đọc câu và đưa ra các việc để bạn xem, bấm Làm mới thật sự ghi sổ, tạo ví, chuyển tiền.</span>
        </p>
      </form>
    );
  } else if (listen.state === "listening") {
    body = <Listening text={listen.text} mode={listen.mode} wallets={usable} onStop={listen.stop} onType={chat ? listen.cancel : typeInstead} onGuide={openGuide} tips={!chat} />;
  } else if (chat) {
    body = (
      <VoiceChat turns={chat.turns} options={chat.options} reply={reply} onReply={setReply} sending={sending} error={parse.isError ? parse.error.message : listen.error ?? undefined}
        onSend={(text) => answer({ text })} onSpeak={() => listen.start()} onRestart={restart} />
    );
  } else if (parse.isPending) {
    body = <Thinking text={transcript} />;
  } else if (listen.state === "error" || parse.isError) {
    body = (
      <div className="grid justify-items-center gap-4 py-6 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-warn-bg text-warn"><Mic className="size-7" /></span>
        <p className="max-w-[28em]">{listen.error ?? parse.error?.message}</p>
        <div className="flex flex-wrap justify-center gap-2.5">
          {isPlanBlocked(parse.error) && <ButtonLink href={AI_PLAN_PATH} onClick={onClose}><Sparkles aria-hidden />Xem các gói</ButtonLink>}
          <Button onClick={restart}><RotateCcw aria-hidden />Nói lại</Button>
          <Button variant="ghost" onClick={typeInstead}><Keyboard aria-hidden />Gõ câu</Button>
        </div>
      </div>
    );
  } else if (drafts) {
    body = (
      <div className="grid grid-cols-1 gap-4 pt-1">
        <div className="rounded-2xl bg-tint px-4 py-3">
          {thread.length ? (
            <>
              <p className="mb-2 text-[13.5px] text-mut">Bạn và AI đã trao đổi</p>
              <div className="grid gap-2">{thread.map((t, i) => <Bubble key={i} turn={t} />)}</div>
            </>
          ) : (
            <>
              <p className="text-[13.5px] text-mut">Bạn vừa nói</p>
              <p className="text-[17px] font-medium">“{transcript}”</p>
            </>
          )}
          <div className="flex flex-wrap gap-x-5">
            {!thread.length && <TextButton onClick={() => edit(transcript, true)}><Pencil aria-hidden />Sửa câu</TextButton>}
            <TextButton onClick={restart}><RotateCcw aria-hidden />Nói lại</TextButton>
          </div>
          {askKeys.length > 0 && usable.length > 1 && <WalletNudge wallets={usable} />}
        </div>
        {parse.data?.notice && (
          <p className="flex flex-wrap items-baseline gap-x-2 rounded-2xl bg-warn-bg px-4 py-3 text-[14.5px] text-warn">
            <span>{parse.data.notice}</span>
            <Link href={AI_PLAN_PATH} onClick={onClose} className="font-semibold underline">Xem các gói</Link>
          </p>
        )}
        {count ? (
          <>
            <WalletAsk asked={asked} total={drafts.length} wallets={usable} picked={usable.find((w) => w.id === askWallet) ?? null} open={askOpen}
              onPick={pickWallet} onReopen={() => setAskOpen(true)} />
            <h3 className="font-semibold">AI hiểu là {count} {actions.length ? "việc" : "khoản"}, bạn xem lại nhé</h3>
            {wallets.data && categories.data && drafts.map((d, i) => (
              <DraftCard key={d.key} draft={d} index={i} wallets={usable} categories={categories.data} today={today} showErrors={checked}
                shortfall={d.type === "expense" ? shortfalls.find((s) => s.walletId === d.walletId) : undefined}
                onChange={(patch) => setDrafts(drafts.map((x) => (x.key === d.key ? { ...x, ...patch } : x)))}
                onRemove={() => setDrafts(drafts.filter((x) => x.key !== d.key))} />
            ))}
            {wallets.data && categories.data && actions.map((a, i) => (
              <ActionCard key={a.key} action={a} index={drafts.length + i} book={book} today={today} showErrors={checked} shortfall={shortOf(a)}
                onChange={(next) => setActions(actions.map((x) => (x.key === a.key ? { ...next, key: a.key } : x)))}
                onRemove={() => setActions(actions.filter((x) => x.key !== a.key))} />
            ))}
          </>
        ) : (
          <p className="py-4 text-center text-mut">Chưa thấy việc nào trong câu này. Bạn nói kèm số tiền nhé, ví dụ “cà phê 30 nghìn”, “tạo ví ZaloPay 300 nghìn”.</p>
        )}
      </div>
    );
  } else {
    body = <Thinking text="" />;
  }

  const footer = guide ? (
    <Button className="w-full" onClick={closeGuide}>{guide === "listen" ? "Đã hiểu, nói thôi" : "Đã hiểu"}</Button>
  ) : drafts && count && !parse.isPending && listen.state !== "listening" && !typing && !chat ? (
    <div className="flex items-center justify-between gap-3">
      <p className="text-[14.5px] text-mut">{actions.length ? `${count} việc · chưa làm` : total ? <>Tổng chi <b className="tabular text-ink">{formatMoney(total)}</b></> : "Chưa lưu gì cả"}</p>
      <Button onClick={trySave} disabled={save.pending || noWallet}>
        {save.pending ? (actions.length ? "Đang làm…" : "Đang lưu…") : noWallet ? "Chọn ví để lưu" : actions.length ? `Làm ${count} việc` : `Lưu ${count} giao dịch`}
      </Button>
    </div>
  ) : undefined;

  return (
    <ActionSheet title={guide ? "Cách nói" : "Nói để ghi"} onClose={onClose} footer={footer}>
      {body}
      {!guide && save.fieldError && <p role="alert" className="mt-4 rounded-2xl bg-danger-bg px-4 py-3 text-[15px] text-danger">{save.fieldError}</p>}
      {shortGuard.dialog}
    </ActionSheet>
  );
}

function form(audio: Blob, history: VoiceTurn[]) {
  const data = new FormData();
  data.set("audio", audio, `ghi-am.${audio.type.includes("wav") ? "wav" : audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm"}`);
  if (history.length) data.set("history", JSON.stringify(history));
  return data;
}
