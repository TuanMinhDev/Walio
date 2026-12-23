"use client";
import { motion } from "motion/react";
import { Camera } from "lucide-react";
import { useState } from "react";
import { SectionHead } from "@/components/page";
import { TextLink } from "@/components/ui/button";
import { formatDayMonth } from "@/lib/dates";
import { useMomentCapture } from "./moment-sheet";
import { PhotoViewer } from "./photo-viewer";
import { chronological, useRecentPhotos } from "./use-photos";

const TILE = "relative size-[84px] shrink-0 snap-start overflow-hidden rounded-[24px]";

/**
 * Dải ảnh gần đây cho Tổng quan: ô đầu là nút Chụp món, sau đó là các ảnh mới nhất.
 * Bấm một ảnh là xem lớn ngay tại chỗ, Xem lịch ảnh dẫn tới trang Ảnh.
 */
export function RecentPhotos() {
  const recent = useRecentPhotos(12);
  const moment = useMomentCapture();
  const [viewing, setViewing] = useState<number | null>(null);
  const photos = recent.data ?? [];
  return (
    <section>
      <SectionHead title="Ảnh gần đây"><TextLink href="/anh">Xem lịch ảnh</TextLink></SectionHead>
      <div className="-mx-1 mt-2 flex snap-x gap-2.5 overflow-x-auto px-1 pt-1 pb-2">
        <motion.button type="button" onClick={moment.choose} whileHover={{ y: -4 }} whileTap={{ scale: 0.95 }}
          className={`${TILE} grid place-content-center justify-items-center gap-1 border-2 border-dashed border-primary/35 bg-tint text-primary`}>
          <Camera className="size-6" />
          <span className="text-[12.5px] font-semibold">Chụp món</span>
        </motion.button>
        {!recent.data && Array.from({ length: 4 }, (_, i) => <span key={i} className={`${TILE} skeleton`} />)}
        {photos.map((p, i) => (
          <motion.button key={p.id} type="button" onClick={() => setViewing(p.id)}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i, type: "spring", stiffness: 300, damping: 26 }}
            whileHover={{ y: -4 }} whileTap={{ scale: 0.95 }}
            aria-label={`${p.note || p.category?.name || "Ảnh"} ngày ${formatDayMonth(p.date)}`}
            className={`${TILE} bg-soft ring-1 ring-line`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ do Cloudinary cắt sẵn */}
            <img src={p.thumb} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/60 to-transparent pt-4 pb-1.5 text-center text-[11.5px] font-bold text-white">{formatDayMonth(p.date)}</span>
          </motion.button>
        ))}
      </div>
      {recent.data && !photos.length && <p className="mt-1 text-[14.5px] text-mut">Chụp món bạn vừa mua hay vừa ăn, ảnh sẽ hiện ở đây và trên lịch ảnh.</p>}
      {viewing !== null && photos.length > 0 && <PhotoViewer photos={chronological(photos)} startId={viewing} onClose={() => setViewing(null)} />}
      {moment.element}
    </section>
  );
}
