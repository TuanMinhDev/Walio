"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Sticker } from "@/components/sticker";
import { cn } from "@/lib/cn";
import { ReceiptSheet } from "./receipt-sheet";
import { VoiceSheet } from "./voice-sheet";

type Open = null | { kind: "voice" } | { kind: "receipt"; file: File; n: number };

const TILE = "flex h-full w-full flex-col items-center gap-1.5 rounded-[22px] px-1.5 py-3 text-center lg:items-start lg:gap-3 lg:rounded-[26px] lg:p-5 lg:text-left";
const PLAIN = "bg-white ring-1 ring-line/50 shadow-[0_16px_36px_-22px_#0f172a2e]";

function Body({ sticker, title, hint }: { sticker: string; title: string; hint: string }) {
  return (
    <>
      <Sticker name={sticker} size={44} className="size-9 drop-shadow-[0_4px_6px_#0f172a26] lg:size-11" />
      <span>
        <b className="block text-[13px] leading-tight lg:text-[17px]">{title}</b>
        <small className="hidden text-[13.5px] leading-snug opacity-75 lg:block">{hint}</small>
      </span>
    </>
  );
}

/** Ô bấm nhấc lên khi rê chuột, lún xuống khi bấm. */
const Lift = ({ i, children }: { i: number; children: ReactNode }) => (
  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * i, type: "spring", stiffness: 300, damping: 26 }} whileHover={{ y: -4 }} whileTap={{ scale: 0.95 }}>
    {children}
  </motion.div>
);

/**
 * Bốn cách bắt đầu nhanh ở đầu Tổng quan: bấm Nói là bật micro ngay, bấm Chụp hóa đơn là mở máy ảnh,
 * rồi tới nhập tay và hỏi trợ lý.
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
      <div className="grid h-full grid-cols-4 gap-2 lg:grid-cols-2 lg:gap-4">
        <Lift i={0}>
          <button type="button" onClick={() => setOpen({ kind: "voice" })} className={cn(TILE, "accent-bg text-white shadow-[0_16px_30px_-16px_var(--primary)]")}>
            <Body sticker="ui-mic" title="Nói để ghi" hint="“Cà phê 30 nghìn”" />
          </button>
        </Lift>
        <Lift i={1}>
          <button type="button" onClick={() => camera.current?.click()} className={cn(TILE, PLAIN)}>
            <Body sticker="ui-camera" title="Chụp hóa đơn" hint="AI đọc tổng tiền, ngày" />
          </button>
        </Lift>
        <Lift i={2}>
          <Link href="/giao-dich/them" className={cn(TILE, PLAIN)}><Body sticker="ui-memo" title="Nhập tay" hint="Tự điền từng ô" /></Link>
        </Lift>
        <Lift i={3}>
          <Link href="/tro-ly" className={cn(TILE, PLAIN)}><Body sticker="ui-robot" title="Hỏi trợ lý" hint="Hỏi về tiền của bạn" /></Link>
        </Lift>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={onFile} />
      {open?.kind === "voice" && <VoiceSheet onClose={() => setOpen(null)} />}
      {open?.kind === "receipt" && (
        <ReceiptSheet key={open.n} file={open.file} onClose={() => setOpen(null)} onRetake={() => camera.current?.click()} onPickOther={() => gallery.current?.click()} />
      )}
    </>
  );
}
