"use client";
import { useMutation } from "@tanstack/react-query";
import { Keyboard, Mic, Pencil, RotateCcw, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button, ButtonLink, TextButton } from "@/components/ui/button";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import type { VoiceResult } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { useCategories } from "../settings/use-categories";
import { useWallets } from "../wallets/use-wallets";
import { DraftCard } from "./draft-card";
import { draftProblem, saveDrafts, withKeys, type EditDraft } from "./drafts";
import { useListen, type Heard } from "./use-listen";
import { useSmartStatus } from "./use-smart-status";

const EXAMPLES = ["Ăn trưa 45 nghìn, cà phê 30 nghìn", "Hôm qua đổ xăng 80k bằng thẻ", "Nhận lương 15 triệu"];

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

function Listening({ text, mode, onStop, onType }: { text: string; mode: "speech" | "record"; onStop: () => void; onType: () => void }) {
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
        {text ? `“${text}”` : mode === "record" ? "Đang ghi âm, nói xong bấm Xong" : "Mời bạn nói…"}
      </p>
      {!text && (
        <ul className="grid gap-1 text-[14.5px] text-mut">
          {EXAMPLES.map((e) => <li key={e}>Ví dụ: “{e}”</li>)}
        </ul>
      )}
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
      <p className="flex items-center gap-2 font-semibold text-strong"><Sparkles aria-hidden className="size-5 animate-pulse" />AI đang tách các khoản…</p>
      {[0, 1].map((i) => (
        <span key={i} className="h-36 animate-shimmer rounded-[22px] bg-[linear-gradient(90deg,var(--soft)_25%,var(--tint)_50%,var(--soft)_75%)] bg-[length:200%_100%]" />
      ))}
    </div>
  );
}

/**
 * Nói để ghi: bật micro ngay khi mở. Nghe xong, câu nghe được hiện ra để sửa; bấm Chốt mới gửi cho AI tách thành các khoản,
 * nên câu nghe sai không tốn lượt AI. Các khoản AI tách ra cũng sửa được rồi mới lưu. Không lưu gì khi chưa bấm lưu.
 * Máy phải ghi âm (trình duyệt không tự nghe ra chữ) thì AI nghe luôn, sửa câu ở bước kết quả.
 */
export function VoiceSheet({ onClose }: { onClose: () => void }) {
  const today = useToday();
  const status = useSmartStatus();
  const wallets = useWallets();
  const categories = useCategories();
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  /** Ô chữ đang chứa câu vừa nghe được (chờ chốt), không phải câu tự gõ từ đầu. */
  const [heardText, setHeardText] = useState(false);
  const [drafts, setDrafts] = useState<EditDraft[] | null>(null);
  const [checked, setChecked] = useState(false);

  const parse = useMutation({
    mutationFn: (heard: Heard) => ("text" in heard ? api.post<VoiceResult>("/smart/voice", heard) : api.upload<VoiceResult>("/smart/voice/audio", form(heard.audio))),
    onSuccess: (result) => {
      setDrafts(withKeys(result.drafts));
      setChecked(false);
    },
  });
  const edit = (text: string, fromSpeech: boolean) => {
    setTyped(text);
    setHeardText(fromSpeech);
    setTyping(true);
  };
  const listen = useListen((heard) => ("text" in heard ? edit(heard.text, true) : parse.mutate(heard)));
  const aiOff = status.data?.ai === false;
  const started = useRef(false);

  // Mở tấm là bật micro luôn, một lần. AI chưa sẵn sàng thì tắt micro và mời nhập tay.
  useEffect(() => {
    if (aiOff) {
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
  }, [aiOff]);

  const restart = () => {
    setDrafts(null);
    setTyping(false);
    parse.reset();
    listen.start();
  };
  const typeInstead = () => {
    listen.cancel();
    edit(listen.text, false);
  };

  const usable = wallets.data?.filter((w) => !w.isArchived) ?? [];
  const save = useAction(() => saveDrafts("voice", drafts!), {
    done: `Đã lưu ${drafts?.length ?? 0} giao dịch`,
    onDone: onClose,
  });
  const total = drafts?.reduce((sum, d) => sum + (d.type === "expense" ? d.amount : 0), 0) ?? 0;
  const trySave = () => {
    setChecked(true);
    if (drafts?.length && drafts.every((d) => !draftProblem(d))) save.run();
  };

  const transcript = parse.data?.transcript || listen.text;
  let body;
  if (aiOff) {
    body = (
      <div className="grid gap-4 py-2">
        <p className="rounded-2xl bg-warn-bg px-4 py-3 text-warn">{status.data?.aiMessage}. Trong lúc chờ, bạn nhập tay nhé.</p>
        <ButtonLink href="/giao-dich/them" onClick={onClose}><Keyboard aria-hidden />Nhập tay</ButtonLink>
      </div>
    );
  } else if (typing) {
    body = (
      <form className="grid gap-3 py-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim().length > 1) { setTyping(false); parse.mutate({ text: typed.trim() }); } }}>
        <label htmlFor="voice-typed" className="text-[14.5px] font-medium text-mut">
          {heardText ? "Bạn vừa nói thế này. Chưa đúng chỗ nào thì sửa, rồi bấm Chốt." : "Gõ như khi nói, nhiều khoản cách nhau bằng dấu phẩy"}
        </label>
        <textarea id="voice-typed" autoFocus={!heardText} rows={heardText ? 4 : 3} maxLength={500} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={EXAMPLES[0]}
          className="w-full rounded-2xl border-[1.5px] border-field bg-white px-4 py-3 text-[17px] placeholder:text-[#7d8c8f]" />
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" disabled={typed.trim().length < 2}><Sparkles aria-hidden />{heardText ? "Chốt, tách các khoản" : "Tách các khoản"}</Button>
          <Button variant="ghost" onClick={restart}><Mic aria-hidden />{heardText ? "Nói lại" : "Nói thay"}</Button>
          {drafts && <Button variant="ghost" onClick={() => setTyping(false)}>Giữ kết quả cũ</Button>}
        </div>
      </form>
    );
  } else if (listen.state === "listening") {
    body = <Listening text={listen.text} mode={listen.mode} onStop={listen.stop} onType={typeInstead} />;
  } else if (parse.isPending) {
    body = <Thinking text={transcript} />;
  } else if (listen.state === "error" || parse.isError) {
    body = (
      <div className="grid justify-items-center gap-4 py-6 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-warn-bg text-warn"><Mic className="size-7" /></span>
        <p className="max-w-[28em]">{listen.error ?? parse.error?.message}</p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button onClick={restart}><RotateCcw aria-hidden />Nói lại</Button>
          <Button variant="ghost" onClick={typeInstead}><Keyboard aria-hidden />Gõ câu</Button>
        </div>
      </div>
    );
  } else if (drafts) {
    body = (
      <div className="grid gap-4 pt-1">
        <div className="rounded-2xl bg-tint px-4 py-3">
          <p className="text-[13.5px] text-mut">Bạn vừa nói</p>
          <p className="text-[17px] font-medium">“{transcript}”</p>
          <div className="flex flex-wrap gap-x-5">
            <TextButton onClick={() => edit(transcript, true)}><Pencil aria-hidden />Sửa câu</TextButton>
            <TextButton onClick={restart}><RotateCcw aria-hidden />Nói lại</TextButton>
          </div>
        </div>
        {drafts.length ? (
          <>
            <h3 className="font-semibold">AI hiểu là {drafts.length} khoản, bạn xem lại nhé</h3>
            {wallets.data && categories.data && drafts.map((d, i) => (
              <DraftCard key={d.key} draft={d} index={i} wallets={usable} categories={categories.data} today={today} showErrors={checked}
                onChange={(patch) => setDrafts(drafts.map((x) => (x.key === d.key ? { ...x, ...patch } : x)))}
                onRemove={() => setDrafts(drafts.filter((x) => x.key !== d.key))} />
            ))}
          </>
        ) : (
          <p className="py-4 text-center text-mut">Chưa thấy khoản thu chi nào trong câu này. Bạn nói kèm số tiền nhé, ví dụ “cà phê 30 nghìn”.</p>
        )}
      </div>
    );
  } else {
    body = <Thinking text="" />;
  }

  const footer = drafts?.length && !parse.isPending && listen.state !== "listening" && !typing ? (
    <div className="flex items-center justify-between gap-3">
      <p className="text-[14.5px] text-mut">{total ? <>Tổng chi <b className="tabular text-ink">{formatMoney(total)}</b></> : "Chưa lưu gì cả"}</p>
      <Button onClick={trySave} disabled={save.pending}>{save.pending ? "Đang lưu…" : `Lưu ${drafts.length} giao dịch`}</Button>
    </div>
  ) : undefined;

  return <ActionSheet title="Nói để ghi" onClose={onClose} footer={footer}>{body}</ActionSheet>;
}

function form(audio: Blob) {
  const data = new FormData();
  data.set("audio", audio, `ghi-am.${audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm"}`);
  return data;
}
