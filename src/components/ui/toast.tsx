"use client";
import { CircleAlert, CircleCheck, CircleX, Info, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

/**
 * Toast kiểu khối tối ở GIỮA màn, icon ở trên, chữ căn giữa — giống app ssp mobile (người dùng chốt 23/12/2026),
 * thay cho dải chữ ở đáy trước đây. Mỗi lúc một toast; chạm vào để tắt sớm. Phần còn lại của màn vẫn bấm xuyên qua.
 */
export type ToastKind = "info" | "success" | "error" | "warning";
const ToastContext = createContext<(text: string, tone?: ToastKind) => void>(() => {});
export const useToast = () => useContext(ToastContext);

const LOOK: Record<ToastKind, { Icon: LucideIcon; color: string }> = {
  success: { Icon: CircleCheck, color: "#6EE7A8" },
  error: { Icon: CircleX, color: "#FF8F8A" },
  warning: { Icon: CircleAlert, color: "#FFD166" },
  info: { Icon: Info, color: "#9CC3FF" },
};

const MIN_MS: Record<ToastKind, number> = { success: 2200, info: 2600, warning: 3600, error: 4000 };
/** Đủ thời gian đọc hết câu: ~45ms mỗi ký tự, không ngắn hơn mức của loại, không quá 7 giây. */
const durationOf = (text: string, tone: ToastKind) => Math.min(7000, Math.max(MIN_MS[tone], 1000 + text.length * 45));

type Toast = { id: number; text: string; tone: ToastKind };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const seq = useRef(0);
  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);
  const show = useCallback((text: string, tone: ToastKind = "info") => {
    clearTimeout(timer.current);
    setToast({ id: ++seq.current, text, tone });
    timer.current = setTimeout(() => setToast(null), durationOf(text, tone));
  }, []);
  return (
    <ToastContext value={show}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center p-8">
        <AnimatePresence>
          {toast && <ToastCard key={toast.id} toast={toast} onClose={hide} />}
        </AnimatePresence>
      </div>
    </ToastContext>
  );
}

function ToastCard({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const { Icon, color } = LOOK[toast.tone];
  return (
    <motion.button
      type="button"
      onClick={onClose}
      aria-label="Tắt thông báo"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      className="pointer-events-auto flex min-w-40 max-w-[300px] flex-col items-center gap-2.5 rounded-[18px] bg-[#1b1726]/92 px-6 pt-5 pb-4 text-center shadow-[0_20px_50px_-12px_#000000a0] backdrop-blur-sm"
    >
      <Icon aria-hidden size={38} strokeWidth={2} style={{ color }} />
      <span className="line-clamp-5 text-[14.5px] font-medium leading-snug text-white">{toast.text}</span>
    </motion.button>
  );
}
