"use client";
import { Mic, RotateCcw, SendHorizontal, Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";
import { Sticker } from "@/components/sticker";
import { Button, TextButton } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { VoiceTurn } from "@/lib/types";

type Props = {
  turns: VoiceTurn[];
  options: string[];
  reply: string;
  onReply: (text: string) => void;
  onSend: (text: string) => void;
  onSpeak: () => void;
  onRestart: () => void;
  /** Câu vừa gửi, đang chờ AI đọc. */
  sending: string | null;
  error?: string;
};

/** Một bong bóng trò chuyện: của người dùng bên phải, của AI bên trái kèm hình robot. */
export function Bubble({ turn }: { turn: VoiceTurn }) {
  const mine = turn.role === "user";
  return (
    <div className={cn("flex items-end gap-2", mine && "justify-end")}>
      {!mine && <Sticker name="ui-robot" size={30} />}
      <p className={cn("max-w-[82%] rounded-[18px] px-3.5 py-2.5 text-[15.5px] leading-snug wrap-anywhere", mine ? "rounded-br-md bg-primary text-white" : "rounded-bl-md bg-soft text-ink")}>{turn.text}</p>
    </div>
  );
}

/**
 * AI chưa hiểu rõ (thường là muốn sửa mà chưa biết khoản nào): hỏi lại trong khung trò chuyện.
 * Bấm câu gợi ý, gõ, hoặc nói câu trả lời (nói xong chữ hiện vào ô, bấm Gửi mới gửi). AI hiểu rồi mới đưa ra việc để xem, chưa làm gì.
 */
export function VoiceChat({ turns, options, reply, onReply, onSend, onSpeak, onRestart, sending, error }: Props) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [turns.length, sending]);
  const send = (text: string) => {
    if (text.trim() && !sending) onSend(text.trim());
  };
  return (
    <div className="grid grid-cols-1 gap-3 pt-1">
      <p className="rounded-2xl bg-tint px-4 py-2.5 text-[14px] text-strong">AI cần hỏi thêm cho chắc. Trả lời xong AI mới đưa ra việc để bạn xem, chưa làm gì cả.</p>
      <div role="log" aria-label="Trò chuyện với AI" className="grid gap-2.5">
        {turns.map((t, i) => <Bubble key={i} turn={t} />)}
        {sending && <Bubble turn={{ role: "user", text: sending }} />}
        {sending && (
          <p role="status" className="flex items-center gap-2 pl-10 text-[14.5px] font-medium text-strong"><Sparkles aria-hidden className="size-4 animate-pulse" />AI đang đọc câu trả lời…</p>
        )}
        <div ref={end} />
      </div>
      {!sending && options.length > 0 && (
        <div className="flex flex-wrap gap-2 pl-10">
          {options.map((o) => (
            <button key={o} type="button" onClick={() => send(o)}
              className="min-h-10 rounded-full bg-white px-3.5 text-left text-[14.5px] font-medium text-strong inset-ring-[1.5px] inset-ring-primary/50 hover:bg-tint">
              {o}
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert" className="rounded-2xl bg-danger-bg px-4 py-2.5 text-[14.5px] text-danger">{error}</p>}
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(reply); }}>
        <label htmlFor="voice-reply" className="sr-only">Câu trả lời</label>
        <textarea id="voice-reply" rows={2} maxLength={500} value={reply} onChange={(e) => onReply(e.target.value)} placeholder="Trả lời AI…" disabled={Boolean(sending)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(reply); } }}
          className="min-w-0 flex-1 rounded-2xl border-[1.5px] border-field bg-white px-3.5 py-2.5 text-base placeholder:text-[#7d8c8f]" />
        <Button variant="ghost" size="sm" onClick={onSpeak} disabled={Boolean(sending)} aria-label="Nói câu trả lời" className="size-12 p-0"><Mic aria-hidden /></Button>
        <Button type="submit" size="sm" disabled={!reply.trim() || Boolean(sending)} aria-label="Gửi" className="size-12 p-0"><SendHorizontal aria-hidden /></Button>
      </form>
      <TextButton className="justify-self-center" onClick={onRestart}><RotateCcw aria-hidden />Nói lại từ đầu</TextButton>
    </div>
  );
}
