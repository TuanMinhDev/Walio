"use client";
import { ArrowUp, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BackButton } from "@/components/back-button";
import { Mascot } from "@/components/mascot";
import { Sticker } from "@/components/sticker";
import { useUser } from "@/components/user-provider";
import { cn } from "@/lib/cn";
import { canUse } from "@/lib/plans";
import { useSmartStatus } from "../smart-entry/use-smart-status";
import { OutOfCredit } from "../ai-plans/out-of-credit";
import { PlanLock } from "../ai-plans/plan-lock";
import { useChat, type ChatItem } from "./use-chat";

const STARTERS = [
  ["ui-chart", "Tháng này tôi tiêu nhiều nhất vào đâu?"],
  ["ui-calendar", "Mỗi ngày tôi còn được tiêu bao nhiêu?"],
  ["ui-fire", "So với tháng trước tôi tiêu thế nào?"],
  ["piggy", "Gợi ý giúp tôi cách tiết kiệm hơn"],
] as const;

const SPRING = { type: "spring", stiffness: 380, damping: 30 } as const;

function Bubble({ item }: { item: ChatItem }) {
  const mine = item.role === "user";
  return (
    <motion.li layout initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING} className={cn("flex items-end gap-2.5", mine && "justify-end")}>
      {!mine && <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-tint"><Mascot size={26} /></span>}
      <p className={cn("max-w-[min(85%,560px)] rounded-[22px] px-4 py-2.5 text-[15.5px] leading-relaxed whitespace-pre-wrap wrap-anywhere",
        mine ? "accent-bg rounded-br-lg text-white shadow-[0_10px_20px_-14px_var(--primary)]" : "rounded-bl-lg bg-white ring-1 ring-line/60 shadow-[0_10px_24px_-20px_#0f172a40]",
        item.failed && "bg-danger-bg text-danger ring-0")}>
        <span className="sr-only">{mine ? "Bạn: " : "Trợ lý: "}</span>{item.text}
      </p>
    </motion.li>
  );
}

/** Ba chấm nhảy trong lúc chờ trợ lý trả lời. */
function Typing() {
  return (
    <motion.li initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" aria-label="Trợ lý đang trả lời" className="flex items-end gap-2.5">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-tint"><Mascot size={26} /></span>
      <span className="flex gap-1.5 rounded-[22px] rounded-bl-lg bg-white px-4 py-4 ring-1 ring-line/60">
        {[0, 1, 2].map((i) => <motion.span key={i} className="size-2 rounded-full bg-primary" animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />)}
      </span>
    </motion.li>
  );
}

function Welcome({ name, onPick, disabled }: { name: string; onPick: (text: string) => void; disabled: boolean }) {
  return (
    <div className="m-auto grid w-full max-w-[640px] justify-items-center gap-4 py-6 text-center">
      <motion.span aria-hidden animate={{ y: [0, -8, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }} className="grid size-24 place-items-center rounded-[32px] bg-white shadow-[0_22px_44px_-22px_var(--primary)] ring-1 ring-line/50">
        <Mascot size={66} />
      </motion.span>
      <div>
        <h2 className="text-[22px] md:text-[26px]">Chào {name}, mình giúp gì được?</h2>
        <p className="mx-auto mt-1.5 max-w-[30em] text-mut">Mình đọc sổ thu chi của bạn để trả lời: tiền đi đâu, còn tiêu được bao nhiêu, nên bớt khoản nào.</p>
      </div>
      <ul className="grid w-full gap-2.5 sm:grid-cols-2">
        {STARTERS.map(([sticker, text], i) => (
          <motion.li key={text} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i, ...SPRING }} whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }}>
            <button type="button" disabled={disabled} onClick={() => onPick(text)} className="flex h-full w-full items-center gap-3 rounded-[20px] bg-white p-3.5 text-left text-[15px] font-medium ring-1 ring-line/60 shadow-[0_12px_28px_-22px_#0f172a40] disabled:opacity-60">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-soft"><Sticker name={sticker} size={24} /></span>{text}
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/** Trò chuyện với trợ lý AI về tiền của mình. */
export function AssistantScreen() {
  const user = useUser();
  const status = useSmartStatus();
  const { items, suggestions, pending, send, reset } = useChat();
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const out = status.data?.credit?.out === true;
  /** Gói Plus hay gói đã hết hạn: chưa có Trợ lý. */
  const locked = !canUse(user.plan, "assistant");
  // Chưa có khóa AI, hết lượt hay gói chưa có Trợ lý thì khóa ô hỏi.
  const off = locked || (status.data ? !status.data.ai || out : false);
  useEffect(() => {
    if (items.length) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [items.length, pending]);
  const submit = (text: string) => {
    setDraft("");
    void send(text);
  };
  return (
    <div className="page-x flex flex-1 flex-col">
      <header className="flex items-center justify-between gap-3 pt-6 md:pt-10">
        <div className="flex min-w-0 items-center gap-3">
          <BackButton />
          <div className="min-w-0">
            <h1>Trợ lý AI</h1>
            <p className="mt-1 text-[15.5px] text-mut">Hỏi về thu chi, ngân sách và các ví của bạn</p>
          </div>
        </div>
        {items.length > 0 && (
          <button type="button" onClick={reset} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-white px-3.5 text-[14.5px] font-semibold text-strong ring-1 ring-line/70 hover:bg-tint">
            <RotateCcw aria-hidden className="size-[18px]" />Trò chuyện mới
          </button>
        )}
      </header>

      {locked && <div className="card mx-auto mt-4 w-full max-w-[820px]"><PlanLock feature="assistant" /></div>}
      {!locked && out && status.data?.ai && <div className="card mx-auto mt-4 w-full max-w-[820px]"><OutOfCredit manual={false} /></div>}
      {!locked && off && !out && (
        <p role="status" className="mt-4 flex items-start gap-3 rounded-[20px] bg-warn-bg p-4 text-[15px] text-warn">
          <Sticker name="ui-warning" size={24} />
          <span>
            Chưa dùng được trợ lý: {status.data?.aiMessage ?? "AI chưa sẵn sàng"}.
            {user.role === "admin" && <> Bạn nhập khóa ở <Link href="/quan-tri/kho-key" className="font-semibold underline">Kho key</Link>.</>}
          </span>
        </p>
      )}

      <div className="flex flex-1 flex-col pt-4 pb-3">
        {items.length === 0 ? (out || locked ? null : <Welcome name={user.name} onPick={submit} disabled={off || pending} />) : (
          <ul aria-live="polite" className="mx-auto grid w-full max-w-[820px] content-start gap-3.5">
            {items.map((item, i) => <Bubble key={i} item={item} />)}
            <AnimatePresence>{pending && <Typing />}</AnimatePresence>
          </ul>
        )}
        <div ref={end} className="h-px scroll-mb-48" />
      </div>

      {/* Ô nhập bám đáy màn hình, nằm trên thanh tab của điện thoại. */}
      <div className="sticky bottom-[calc(88px+env(safe-area-inset-bottom))] z-10 mx-auto mb-[calc(96px+env(safe-area-inset-bottom))] w-full max-w-[820px] md:bottom-5 md:mb-6">
        {suggestions.length > 0 && !pending && (
          <ul className="no-scrollbar -mx-4 mb-2 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {suggestions.map((text, i) => (
              <motion.li key={text} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * i }} className="shrink-0">
                <button type="button" onClick={() => submit(text)} className="min-h-9 rounded-full bg-white px-3.5 text-[14px] font-medium whitespace-nowrap text-strong ring-1 ring-track hover:bg-tint">{text}</button>
              </motion.li>
            ))}
          </ul>
        )}
        <form onSubmit={(e) => { e.preventDefault(); submit(draft); }} className="flex items-end gap-2 rounded-[26px] bg-white/95 p-2 pl-4 shadow-[0_18px_40px_-18px_#0f172a59] ring-1 ring-line/70 backdrop-blur-xl">
          <textarea aria-label="Câu hỏi cho trợ lý" rows={1} value={draft} maxLength={2000} disabled={off} placeholder={locked ? "Trợ lý có trong gói Pro và Max" : out ? "Hết lượt AI tháng này" : off ? "Trợ lý chưa sẵn sàng" : "Hỏi về tiền của bạn…"}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(draft); } }}
            className="field-sizing-content max-h-36 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-[16px] outline-none placeholder:text-mut" />
          <motion.button type="submit" aria-label="Gửi" disabled={off || pending || !draft.trim()} whileTap={{ scale: 0.9 }} className="accent-bg grid size-11 shrink-0 place-items-center rounded-full text-white shadow-[0_8px_18px_-8px_var(--primary)] disabled:bg-line disabled:bg-none disabled:text-mut disabled:shadow-none">
            <ArrowUp aria-hidden className="size-5" />
          </motion.button>
        </form>
      </div>
    </div>
  );
}
