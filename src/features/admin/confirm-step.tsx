"use client";
import { ArrowLeft, ArrowRight, type LucideIcon } from "lucide-react";
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

type Step = { slot: HTMLElement | null; show: (delta: number) => void };
const StepContext = createContext<Step | null>(null);

/**
 * Trong modal: bước xác nhận thay chỗ nội dung modal, không bật thêm hộp thứ hai chồng lên.
 * Nội dung cũ chỉ bị ẩn chứ không mất, nên bấm Quay lại thấy y nguyên những gì đã chọn.
 */
export function StepHost({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(0);
  const show = useCallback((delta: number) => setOpen((n) => n + delta), []);
  const value = useMemo(() => ({ slot, show }), [slot, show]);
  return (
    <StepContext value={value}>
      <div hidden={open > 0}>{children}</div>
      <div ref={setSlot} />
    </StepContext>
  );
}

type ConfirmProps = { title: string; children: ReactNode; action: string; pending: boolean; onYes: () => void; onClose: () => void };

function Actions({ action, pending, onYes, onClose, back }: Omit<ConfirmProps, "title" | "children"> & { back: string }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <Button disabled={pending} onClick={onYes}>{pending ? "Đang chuyển, có thể mất vài phút…" : action}</Button>
      <Button variant="ghost" disabled={pending} onClick={onClose}>{back}</Button>
    </div>
  );
}

/** Xác nhận trước khi chuyển: trong modal thì là một bước của modal, trên trang thì là hộp thoại. */
export function Confirm({ title, children, ...actions }: ConfirmProps) {
  const step = use(StepContext);
  const show = step?.show;
  useEffect(() => {
    if (!show) return;
    show(1);
    return () => show(-1);
  }, [show]);
  if (!step) {
    return (
      <Dialog title={title} onClose={actions.onClose}>
        <div className="grid gap-3 text-[15px]">{children}</div>
        <Actions {...actions} back="Thôi" />
      </Dialog>
    );
  }
  if (!step.slot) return null;
  return createPortal(
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Quay lại" disabled={actions.pending} onClick={actions.onClose}
          className="grid size-10 shrink-0 place-items-center rounded-xl text-strong inset-ring-[1.5px] inset-ring-track hover:bg-tint disabled:opacity-50">
          <ArrowLeft aria-hidden className="size-5" />
        </button>
        <h3 className="text-[18px] font-semibold">{title}</h3>
      </div>
      <div className="grid gap-3 text-[15px]">{children}</div>
      <Actions {...actions} back="Quay lại" />
    </div>,
    step.slot,
  );
}

/** Hai ô "từ đâu sang đâu" ở đầu bước xác nhận. */
export function FromTo({ icon: Icon, from, to }: { icon: LucideIcon; from: [string, string]; to: [string, string] }) {
  const place = ([name, sub]: [string, string]) => (
    <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-soft px-3 py-2.5">
      <Icon aria-hidden className="size-5 shrink-0 text-primary" />
      <span className="min-w-0"><b className="block truncate">{name}</b><small className="block truncate text-[13px] text-mut">{sub}</small></span>
    </div>
  );
  return (
    <div className="flex items-center gap-2">
      {place(from)}
      <ArrowRight aria-label="sang" className="size-5 shrink-0 text-mut" />
      {place(to)}
    </div>
  );
}
