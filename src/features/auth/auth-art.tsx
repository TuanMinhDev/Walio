"use client";
import { Camera, ChartColumn, Mic } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Mascot as BotArt } from "@/components/mascot";
import { Sticker } from "@/components/sticker";
import { cn } from "@/lib/cn";

/** Lời nhân vật nói ở màn đăng nhập, đổi câu sau vài giây. */
const LINES = ["Chào bạn! Mình là trợ lý chi tiêu.", "Hôm nay mình ghi khoản nào đây?", "Vào xem tháng này tiền đi đâu nhé!"];
const LINE_EVERY_MS = 4200;

/** Hình dán bay quanh nhân vật. Chỉ hiện ở màn rộng. */
const FLOATERS = [
  { name: "coin", size: 54, at: "top-[20%] left-[7%]" },
  { name: "piggy", size: 62, at: "top-[14%] right-[9%]" },
  { name: "receipt", size: 50, at: "bottom-[30%] right-[6%]" },
  { name: "ui-chart", size: 56, at: "bottom-[34%] left-[10%]" },
  { name: "coffee", size: 44, at: "top-[44%] left-[20%]" },
  { name: "shopping-bag", size: 46, at: "top-[40%] right-[19%]" },
];
const POINTS = [
  { icon: Mic, text: "Nói một câu là ghi xong" },
  { icon: Camera, text: "Chụp hóa đơn, tự điền số" },
  { icon: ChartColumn, text: "Biết tiền đi đâu mỗi tháng" },
];
const POP = { type: "spring", stiffness: 260, damping: 17 } as const;

function Mascot() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setI((n) => (n + 1) % LINES.length), LINE_EVERY_MS);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="relative flex items-center gap-3.5 max-lg:mx-auto max-lg:w-full max-lg:max-w-[456px] lg:my-auto lg:flex-col-reverse lg:gap-6">
      <motion.div aria-hidden initial={{ opacity: 0, scale: 0.4, rotate: -24 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ ...POP, delay: 0.15 }}
        className="relative grid size-[92px] shrink-0 place-items-center rounded-full bg-white shadow-[0_22px_44px_-20px_#0a1430] lg:size-[190px]">
        <span className="animate-ping-soft absolute inset-0 rounded-full bg-white/15" />
        <motion.span animate={{ y: [0, -7, 0], rotate: [0, -5, 4, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }} className="relative">
          <BotArt size={132} className="size-[64px] lg:size-[132px]" />
        </motion.span>
      </motion.div>
      <div className="relative min-h-[52px] min-w-0 flex-1 lg:flex lg:min-h-[58px] lg:w-full lg:flex-none lg:justify-center">
        <AnimatePresence mode="wait">
          <motion.p key={i} role="status" initial={{ opacity: 0, scale: 0.7, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.85, y: -6 }} transition={{ type: "spring", stiffness: 380, damping: 24 }}
            className="inline-block origin-left rounded-[20px] rounded-bl-md bg-white px-4 py-3 text-[15px] leading-snug font-medium text-ink shadow-[0_16px_34px_-14px_#0f172a80] lg:origin-bottom lg:rounded-[24px] lg:rounded-bl-[24px] lg:px-5 lg:py-3.5 lg:text-[17px]">
            {LINES[i]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Nửa trang trí của màn đăng nhập và đăng ký: tên ứng dụng, nhân vật chào, vài điểm chính. */
export function AuthArt() {
  return (
    <div className="hero-bg relative isolate flex flex-col gap-6 overflow-hidden rounded-b-[34px] px-5 pt-6 pb-14 text-hero-ink sm:px-8 lg:gap-8 lg:rounded-[36px] lg:px-12 lg:py-10">
      <span aria-hidden className="animate-float pointer-events-none absolute -top-24 right-[6%] -z-10 size-80 rounded-full bg-glow/35 blur-3xl" />
      <span aria-hidden className="animate-float pointer-events-none absolute -bottom-32 -left-20 -z-10 size-96 rounded-full bg-hero-2/45 blur-3xl [animation-delay:-7s]" />
      {FLOATERS.map((f, n) => (
        <motion.span key={f.name} aria-hidden initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...POP, delay: 0.35 + n * 0.09 }}
          className={cn("pointer-events-none absolute -z-10 hidden lg:block", f.at)}>
          <motion.span className="block drop-shadow-[0_14px_16px_#0f172a40]" animate={{ y: [0, n % 2 ? 12 : -12, 0], rotate: [0, n % 2 ? -8 : 8, 0] }} transition={{ duration: 4.5 + n * 0.6, repeat: Infinity, ease: "easeInOut" }}>
            <Sticker name={f.name} size={f.size} />
          </motion.span>
        </motion.span>
      ))}
      <p className="flex items-center gap-3 text-[19px] font-semibold max-lg:mx-auto max-lg:w-full max-lg:max-w-[456px] lg:text-[22px]">
        <span aria-hidden className="grid size-11 place-items-center rounded-2xl bg-white/18 ring-1 ring-white/30"><Sticker name="ui-wallet" size={30} /></span>
        Quản Lý Chi Tiêu
      </p>
      <Mascot />
      <div className="hidden lg:block">
        <p className="max-w-[20em] text-[28px] leading-[1.2] font-semibold tracking-tight xl:text-[32px]">Ghi khoản chi trong vài giây. Biết tiền đi đâu, còn được tiêu bao nhiêu.</p>
        <ul className="mt-6 flex flex-wrap gap-2.5">
          {POINTS.map((point, n) => (
            <motion.li key={point.text} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...POP, delay: 0.6 + n * 0.1 }}
              className="flex items-center gap-2 rounded-full bg-white/14 py-2 pr-4 pl-3 text-[14.5px] font-medium ring-1 ring-white/25 backdrop-blur-sm">
              <point.icon aria-hidden className="size-[18px]" strokeWidth={2} />{point.text}
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}
