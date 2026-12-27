"use client";
import { Bell, ChevronRight, CircleHelp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Sticker } from "@/components/sticker";
import { ActionSheet } from "@/components/ui/action-sheet";
import { UserAvatar } from "@/components/user-avatar";
import { useToday, useUser } from "@/components/user-provider";
import { isBirthday } from "@/lib/profile";
import { cn } from "@/lib/cn";
import { formatDayTitle } from "@/lib/dates";
import type { Notice } from "./notices";
import { openTour } from "../tour/tour-store";

/** Câu hỏi thăm dưới lời chào, mỗi lần vào chọn ngẫu nhiên một câu. */
const LINES = [
  "Nay bạn đã chi tiêu gì chưa?",
  "Hôm nay ví của bạn thế nào rồi?",
  "Ghi một khoản cho ngày hôm nay nhé?",
  "Tiêu gì thì tiêu, nhớ ghi lại nha!",
  "Cùng xem tiền của bạn đang đi đâu nào.",
  "Một ngày tiêu khéo bắt đầu từ đây.",
  "Sáng nay cà phê hết bao nhiêu thế?",
  "Chúc bạn một ngày chi tiêu thảnh thơi!",
  "Hôm nay mình tiết kiệm thêm chút nhé?",
  "Có khoản nào mới cần ghi không nè?",
];
const TONES = { danger: "bg-danger-bg", warn: "bg-warn-bg", tint: "bg-tint", good: "bg-good-bg" };
const ROTATE_MS = 4500;

/** Dải thông báo chạy ngang: mỗi lúc hiện một tin, tự đổi sang tin kế. Bấm là tới chỗ xử lý. */
function Ticker({ notices }: { notices: Notice[] }) {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (notices.length < 2) return;
    const timer = setInterval(() => setTurn((t) => t + 1), ROTATE_MS);
    return () => clearInterval(timer);
  }, [notices.length]);
  if (!notices.length) return null;
  const notice = notices[turn % notices.length];
  return (
    <div aria-live="off" className="relative h-12 overflow-hidden rounded-2xl bg-white text-ink shadow-[0_12px_28px_-22px_#0f172a40] ring-1 ring-line/50">
      <AnimatePresence initial={false}>
        <motion.div key={notice.key} initial={{ x: "60%", opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: "-60%", opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 30 }} className="absolute inset-0">
          <Link href={notice.href} className="flex h-full items-center gap-2.5 pr-2 pl-2">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl", TONES[notice.tone])}><Sticker name={notice.sticker} size={20} /></span>
            <span className="min-w-0 flex-1 truncate text-[14.5px]"><b>{notice.title}.</b> <span className="text-mut">{notice.text}</span></span>
            {notices.length > 1 && <span className="tabular shrink-0 text-[12.5px] text-mut">{(turn % notices.length) + 1}/{notices.length}</span>}
            <ChevronRight aria-hidden className="size-4 shrink-0 text-mut" />
          </Link>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/**
 * Hàng đầu Tổng quan, nằm trên nền màu: avatar, lời chào kèm một câu hỏi thăm ngẫu nhiên, nút ? mở lớp hướng dẫn, chuông thông báo;
 * bên dưới là dải thông báo chạy ngang.
 */
export function Greeting({ notices }: { notices?: Notice[] }) {
  const user = useUser();
  const today = useToday();
  const [open, setOpen] = useState(false);
  // Chọn một lần cho mỗi lần mở màn. Lần vẽ trên máy chủ và trên trình duyệt có thể chọn câu khác nhau, nên giữ câu của máy chủ.
  const [line] = useState(() => LINES[Math.floor(Math.random() * LINES.length)]);
  const count = notices?.length ?? 0;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex items-center gap-3">
        <motion.div initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 16 }}>
          <Link href="/cai-dat" aria-label="Tài khoản của bạn" className="block shrink-0 rounded-full shadow-[0_10px_22px_-10px_#0a1430]">
            <UserAvatar className="size-12 bg-white text-[19px] ring-[3px] ring-white/35 md:size-14 md:text-[22px]" />
          </Link>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08, type: "spring", stiffness: 280, damping: 26 }} className="min-w-0 flex-1">
          <p className="text-[13.5px] text-hero-mut">{formatDayTitle(today, today)}</p>
          <h1 className="truncate text-[21px] md:text-[26px]">Xin chào, {user.name}</h1>
          <p suppressHydrationWarning className="truncate text-[14.5px] text-hero-mut md:text-[15.5px]">{isBirthday(user.birthday, today) ? "Chúc mừng sinh nhật! Hôm nay là ngày của bạn." : line}</p>
        </motion.div>
        <motion.button type="button" data-tour="help" onClick={() => openTour()} aria-label="Hướng dẫn dùng app" whileTap={{ scale: 0.88 }}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-glass text-hero-ink ring-1 ring-white/25 backdrop-blur-md">
          <CircleHelp aria-hidden className="size-[22px]" />
        </motion.button>
        <motion.button type="button" data-tour="bell" onClick={() => setOpen(true)} aria-label={count ? `Thông báo, ${count} tin` : "Thông báo, chưa có tin"} whileTap={{ scale: 0.88 }}
          animate={count ? { rotate: [0, -14, 12, -8, 6, 0] } : undefined} transition={{ delay: 1, duration: 0.9 }}
          className="relative grid size-12 shrink-0 place-items-center rounded-full bg-glass text-hero-ink ring-1 ring-white/25 backdrop-blur-md">
          <Bell aria-hidden className="size-[22px]" />
          {count > 0 && <span aria-hidden className="tabular absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11.5px] font-semibold text-white ring-2 ring-white/80">{count}</span>}
        </motion.button>
      </div>
      {notices && <Ticker notices={notices} />}
      {open && (
        <ActionSheet title="Thông báo" onClose={() => setOpen(false)}>
          {!count ? (
            <div className="grid justify-items-center gap-2 py-8 text-center">
              <Sticker name="ui-check" size={56} />
              <b>Mọi thứ đang ổn</b>
              <p className="text-mut">Chưa có gì cần bạn để ý.</p>
            </div>
          ) : (
            <ul className="grid gap-1">
              {notices!.map((n, i) => (
                <motion.li key={n.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
                  <Link href={n.href} className="flex items-center gap-3.5 rounded-2xl px-1.5 py-2.5 hover:bg-soft">
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", TONES[n.tone])}><Sticker name={n.sticker} size={26} /></span>
                    <span className="min-w-0 flex-1"><b className="block leading-snug">{n.title}</b><small className="block text-[13.5px] text-mut">{n.text}</small></span>
                    <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />
                  </Link>
                </motion.li>
              ))}
            </ul>
          )}
        </ActionSheet>
      )}
    </div>
  );
}
