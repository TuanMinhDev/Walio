"use client";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "info" | "error";
const ToastContext = createContext<(text: string, tone?: Tone) => void>(() => {});
export const useToast = () => useContext(ToastContext);

const SHOW_MS = { info: 3000, error: 6000 };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ text: string; tone: Tone } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((text: string, tone: Tone = "info") => {
    clearTimeout(timer.current);
    setToast({ text, tone });
    timer.current = setTimeout(() => setToast(null), SHOW_MS[tone]);
  }, []);
  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-7">
        {toast && <p className={cn("rounded-xl px-5 py-3 text-[15px] text-white shadow-lg", toast.tone === "error" ? "bg-danger" : "bg-ink")}>{toast.text}</p>}
      </div>
    </ToastContext>
  );
}
