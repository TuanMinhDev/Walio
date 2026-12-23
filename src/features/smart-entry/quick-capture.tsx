"use client";
import { Camera, ImageUp, Keyboard, Mic } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { ActionSheet } from "@/components/ui/action-sheet";
import { cn } from "@/lib/cn";
import { ReceiptSheet } from "./receipt-sheet";
import { VoiceSheet } from "./voice-sheet";

type Open = null | { kind: "voice" } | { kind: "receipt"; file: File; n: number };

const PILL = "inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-2xl px-3 text-[14.5px] font-semibold whitespace-nowrap sm:gap-2 sm:px-4 sm:text-[15.5px]";
const GLASS = "bg-glass text-hero-ink ring-1 ring-white/20 backdrop-blur-md hover:brightness-110";

/** Ô bấm nhấc lên khi rê chuột, lún xuống khi bấm. */
const Lift = ({ i, children }: { i: number; children: ReactNode }) => (
  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + 0.06 * i, type: "spring", stiffness: 300, damping: 26 }} whileHover={{ y: -3 }} whileTap={{ scale: 0.94 }} className="grid min-w-0">
    {children}
  </motion.div>
);

const CHOICE = "flex w-full items-center gap-3.5 rounded-2xl bg-soft px-4 py-3.5 text-left transition hover:bg-tint";
const CHOICE_ICON = "grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-white";

/**
 * Ba cách ghi nhanh trên nền màu của Tổng quan: bấm Nói là bật micro ngay, bấm Chụp hóa đơn thì chọn chụp mới
 * hoặc lấy ảnh có sẵn trong thư viện, còn lại là nhập tay.
 */
export function QuickCapture() {
  const [open, setOpen] = useState<Open>(null);
  const [choosing, setChoosing] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) setOpen({ kind: "receipt", file, n: Date.now() });
  };
  /** Bấm ô chọn ảnh ngay trong lượt bấm, trình duyệt mới cho mở máy ảnh hay thư viện. */
  const pick = (input: React.RefObject<HTMLInputElement | null>) => {
    setChoosing(false);
    input.current?.click();
  };
  return (
    <>
      <div className="flex gap-2 sm:gap-2.5">
        <Lift i={0}>
          <button type="button" onClick={() => setOpen({ kind: "voice" })} className={cn(PILL, "bg-white text-strong shadow-[0_12px_24px_-14px_#0a1430]")}><Mic aria-hidden className="size-[18px] shrink-0" />Nói</button>
        </Lift>
        <Lift i={1}>
          <button type="button" onClick={() => setChoosing(true)} className={cn(PILL, GLASS)}><Camera aria-hidden className="size-[18px] shrink-0" />Chụp hóa đơn</button>
        </Lift>
        <Lift i={2}>
          <Link href="/giao-dich/them" className={cn(PILL, GLASS)}><Keyboard aria-hidden className="size-[18px] shrink-0" />Nhập tay</Link>
        </Lift>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={onFile} />
      {choosing && (
        <ActionSheet title="Hóa đơn" onClose={() => setChoosing(false)}>
          <div className="grid gap-2.5">
            <button type="button" onClick={() => pick(camera)} className={CHOICE}>
              <span aria-hidden className={CHOICE_ICON}><Camera className="size-5" /></span>
              <span className="min-w-0"><b className="block text-[16px] text-ink">Chụp ảnh</b><small className="block text-[14px] text-mut">Mở máy ảnh, chụp tờ hóa đơn</small></span>
            </button>
            <button type="button" onClick={() => pick(gallery)} className={CHOICE}>
              <span aria-hidden className={CHOICE_ICON}><ImageUp className="size-5" /></span>
              <span className="min-w-0"><b className="block text-[16px] text-ink">Chọn từ thư viện ảnh</b><small className="block text-[14px] text-mut">Ảnh hóa đơn đã chụp, hóa đơn điện tử hay ảnh chụp màn hình</small></span>
            </button>
          </div>
        </ActionSheet>
      )}
      {open?.kind === "voice" && <VoiceSheet onClose={() => setOpen(null)} />}
      {open?.kind === "receipt" && (
        <ReceiptSheet key={open.n} file={open.file} onClose={() => setOpen(null)} onRetake={() => camera.current?.click()} onPickOther={() => gallery.current?.click()} />
      )}
    </>
  );
}
