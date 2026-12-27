"use client";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTouring } from "@/features/tour/tour-store";
import { Mascot } from "../mascot";
import { ADD_PATH, ASSISTANT_PATH } from "./nav-items";

/** Câu nhân vật hỏi ở Tổng quan, mỗi lần vào chọn ngẫu nhiên một câu. */
const HOME_LINES = [
  "Hôm nay bạn tiêu gì chưa? Kể mình nghe nào!",
  "Vừa mua gì đó à? Ghi lại kẻo quên nhé.",
  "Muốn biết tháng này tiền đi đâu không?",
  "Mình xem giúp bạn còn tiêu được bao nhiêu nhé?",
  "Ly cà phê sáng nay ghi vào sổ chưa ta?",
  "Có khoản nào cần mình nhắc không?",
];
/** Câu hỏi theo màn, chỉ hiện một lần mỗi phiên để không làm phiền. */
const PAGE_LINES: Record<string, string> = {
  "/giao-dich": "Tìm khoản nào không ra? Hỏi mình thử xem.",
  "/ngan-sach": "Cần mình gợi ý hạn mức cho tháng này không?",
  "/bao-cao": "Muốn mình tóm tắt báo cáo bằng vài câu không?",
  "/vi": "Muốn biết ví nào đang vơi nhanh nhất không?",
  "/khoan-no": "Cần mình nhắc khoản nào sắp tới hạn không?",
};
const SEEN_KEY = "nhan-vat-da-hoi";
const SHOW_AFTER_MS = 1400;
const HIDE_AFTER_MS = 11_000;

function lineFor(path: string) {
  if (path === "/tong-quan") return HOME_LINES[Math.floor(Math.random() * HOME_LINES.length)];
  const line = PAGE_LINES[path];
  if (!line) return null;
  const seen: string[] = JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]");
  if (seen.includes(path)) return null;
  sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen, path]));
  return line;
}

/**
 * Nhân vật trợ lý ở góc phải dưới. Vào màn thì bật lên, lát sau hiện bong bóng hỏi một câu kèm hai nút trả lời nhanh.
 * Bấm vào nhân vật là mở trợ lý AI. Ẩn khi đang ở màn trợ lý hoặc đang nhập giao dịch. Đang hướng dẫn thì không hiện bong bóng.
 */
export function AssistantFab() {
  const path = usePathname();
  const [bubble, setBubble] = useState<{ path: string; text: string } | null>(null);
  const touring = useTouring();
  const hidden = path === ASSISTANT_PATH || path.startsWith(ADD_PATH) || /\/sua$/.test(path);
  useEffect(() => {
    if (hidden) return;
    let hide: ReturnType<typeof setTimeout>;
    const show = setTimeout(() => {
      const text = lineFor(path);
      if (!text) return;
      setBubble({ path, text });
      hide = setTimeout(() => setBubble(null), HIDE_AFTER_MS);
    }, SHOW_AFTER_MS);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [path, hidden]);
  if (hidden) return null;
  // Bong bóng của màn trước không hiện sang màn mới.
  const line = !touring && bubble?.path === path ? bubble.text : null;
  return (
    <div className="pointer-events-none fixed right-4 bottom-[calc(92px+env(safe-area-inset-bottom))] z-20 flex flex-col items-end gap-2 md:right-7 md:bottom-7">
      <AnimatePresence>
        {line && (
          <motion.div key={line} role="status" initial={{ opacity: 0, scale: 0.6, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.7, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 24 }}
            className="pointer-events-auto relative mr-1 w-[min(280px,calc(100vw-32px))] origin-bottom-right rounded-[22px] rounded-br-md bg-white p-3.5 pr-9 shadow-[0_18px_40px_-16px_#0f172a66] ring-1 ring-line/60">
            <p className="text-[15px] leading-snug font-medium">{line}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Link href={ADD_PATH} className="accent-bg inline-flex min-h-9 items-center rounded-full px-3.5 text-[14px] font-semibold text-white">Ghi ngay</Link>
              <Link href={ASSISTANT_PATH} className="inline-flex min-h-9 items-center rounded-full bg-tint px-3.5 text-[14px] font-semibold text-strong">Hỏi trợ lý</Link>
            </div>
            <button type="button" aria-label="Đóng lời nhắc" onClick={() => setBubble(null)} className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full text-mut hover:bg-soft"><X className="size-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div key={path} initial={{ opacity: 0, scale: 0.3, y: 40, rotate: -30 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }} transition={{ delay: 0.35, type: "spring", stiffness: 300, damping: 16 }}
        whileHover={{ scale: 1.1, rotate: -6 }} whileTap={{ scale: 0.88 }} className="pointer-events-auto">
        <Link href={ASSISTANT_PATH} aria-label="Hỏi trợ lý AI" data-tour="fab" className="relative grid size-[62px] place-items-center rounded-full bg-white shadow-[0_16px_34px_-12px_var(--primary)] ring-1 ring-line/60 md:size-[68px]">
          <span aria-hidden className="animate-ping-soft absolute inset-0 rounded-full bg-primary/20" />
          {/* Nhân vật nhún nhảy nhẹ, có lời thoại thì lắc đầu như đang nói.
              Đổi kiểu thì dựng lại phần tử: bỏ rotate khỏi vòng lặp đang chạy làm motion tính ra thời lượng âm và báo lỗi. */}
          <motion.span key={line ? "noi" : "nhun"} aria-hidden animate={line ? { rotate: [0, -10, 8, -6, 0], y: [0, -4, 0] } : { y: [0, -4, 0] }} transition={{ duration: line ? 1.4 : 2.6, repeat: Infinity, ease: "easeInOut" }} className="relative">
            <Mascot size={44} />
          </motion.span>
        </Link>
      </motion.div>
    </div>
  );
}
