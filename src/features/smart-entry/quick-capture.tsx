"use client";
import { Camera, Keyboard, Mic } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { ReceiptSheet } from "./receipt-sheet";
import { VoiceSheet } from "./voice-sheet";

type Open = null | { kind: "voice" } | { kind: "receipt"; file: File; n: number };

const TILE = "group relative isolate flex min-h-[112px] flex-col items-start justify-between gap-3 overflow-hidden rounded-[22px] p-4 text-left transition-transform hover:-translate-y-0.5 active:scale-[.98] sm:min-h-[124px] sm:p-5";

/**
 * Hai cách ghi nhanh đứng đầu Tổng quan: bấm Nói là bật micro ngay, bấm Chụp hóa đơn là mở máy ảnh.
 * Nhập tay để ở dưới cho ai cần.
 */
export function QuickCapture() {
  const [open, setOpen] = useState<Open>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) setOpen({ kind: "receipt", file, n: Date.now() });
  };
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <button type="button" onClick={() => setOpen({ kind: "voice" })} className={`${TILE} bg-cta text-cta-ink shadow-[0_16px_34px_-18px_#0a1430]`}>
          <span className="relative grid size-12 place-items-center">
            <span aria-hidden className="absolute inset-0 animate-ping-soft rounded-full bg-primary/35" />
            <span className="relative grid size-12 place-items-center rounded-full bg-linear-to-br from-primary to-hero-2 text-white shadow-[0_8px_18px_-8px_var(--primary)]">
              <Mic aria-hidden className="size-6" />
            </span>
          </span>
          <span>
            <b className="block text-[18px] leading-tight sm:text-[19px]">Nói để ghi</b>
            <small className="block text-[13px] leading-snug opacity-75">“Cà phê 30 nghìn”</small>
          </span>
        </button>
        <button type="button" onClick={() => camera.current?.click()} className={`${TILE} bg-glass text-hero-ink ring-1 ring-white/25 backdrop-blur-md`}>
          <span className="grid size-12 place-items-center rounded-full bg-white/20 ring-1 ring-white/30">
            <Camera aria-hidden className="size-6" />
          </span>
          <span>
            <b className="block text-[18px] leading-tight sm:text-[19px]">Chụp hóa đơn</b>
            <small className="block text-[13px] leading-snug text-hero-mut">AI đọc tổng tiền, ngày</small>
          </span>
        </button>
      </div>
      <Link href="/giao-dich/them" className="mt-2.5 inline-flex min-h-10 items-center gap-2 rounded-full bg-glass px-4 text-[14.5px] font-semibold text-hero-ink ring-1 ring-white/20 hover:brightness-110">
        <Keyboard aria-hidden className="size-[18px]" />Nhập tay
      </Link>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={onFile} />
      {open?.kind === "voice" && <VoiceSheet onClose={() => setOpen(null)} />}
      {open?.kind === "receipt" && (
        <ReceiptSheet key={open.n} file={open.file} onClose={() => setOpen(null)} onRetake={() => camera.current?.click()} onPickOther={() => gallery.current?.click()} />
      )}
    </>
  );
}
