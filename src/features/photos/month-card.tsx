"use client";
import { Plus } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { daysInMonth, formatDayMonth, weekdayOf } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { PhotoDto } from "@/lib/types";
import { chronological, usePhotoMonth } from "./use-photos";

const pad = (n: number) => String(n).padStart(2, "0");
const CELL = "grid aspect-square place-items-center rounded-[10px] sm:rounded-[13px]";

type Props = { month: string; today: string; onOpen: (photos: PhotoDto[], id: number) => void; onCapture: () => void };

/**
 * Một tháng kiểu lịch kỷ niệm: ngày có ảnh hiện ảnh nhỏ, ngày không có là một chấm,
 * hôm nay là ô dấu cộng để chụp, ngày chưa tới là ô nhạt. Tuần bắt đầu từ Chủ nhật.
 */
export function MonthCard({ month, today, onOpen, onCapture }: Props) {
  const { data, error } = usePhotoMonth(month);
  const byDate = new Map(data?.days.map((d) => [d.date, d.photos]));
  const all = data ? chronological(data.days.flatMap((d) => d.photos)) : [];
  const lead = weekdayOf(`${month}-01`);
  const summary = error ? "Chưa tải được" : !data ? "Đang tải" : data.count ? `${data.count} ảnh${data.spent > 0 ? ` · ${formatMoney(data.spent)}` : ""}` : "Chưa có ảnh";
  return (
    <section aria-label={`Ảnh tháng ${Number(month.slice(5))} năm ${month.slice(0, 4)}`} className="overflow-hidden rounded-[22px] border border-line bg-white p-0!">
      <header className="flex items-baseline justify-between gap-2 bg-soft px-4 py-3">
        <h2 className="text-[17px]">Tháng {Number(month.slice(5))} {month.slice(0, 4)}</h2>
        <small className="text-[13px] text-mut">{summary}</small>
      </header>
      <div className="grid grid-cols-7 gap-1.5 p-3 pb-3.5 sm:gap-2 sm:p-4">
        {Array.from({ length: lead }, (_, i) => <span key={`trống-${i}`} />)}
        {Array.from({ length: daysInMonth(month) }, (_, i) => {
          const date = `${month}-${pad(i + 1)}`;
          const photos = byDate.get(date);
          if (photos) {
            return (
              <motion.button key={date} type="button" onClick={() => onOpen(all, photos[photos.length - 1].id)} whileHover={{ y: -2, scale: 1.06 }} whileTap={{ scale: 0.92 }}
                initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}
                aria-label={`${formatDayMonth(date)}: ${photos.length} ảnh`}
                className={cn(CELL, "relative overflow-hidden bg-tint shadow-[0_4px_8px_-4px_#1637a866]", date === today && "ring-2 ring-primary ring-offset-1")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ do Cloudinary cắt sẵn */}
                <img src={photos[0].thumb} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
                {photos.length > 1 && <span className="absolute right-0.5 bottom-0.5 rounded-full bg-black/60 px-1 text-[10px] leading-[15px] font-bold text-white">{photos.length}</span>}
              </motion.button>
            );
          }
          if (date === today) {
            return <button key={date} type="button" aria-label="Chụp món hôm nay" onClick={onCapture} className={cn(CELL, "border-2 border-primary bg-tint text-primary transition-transform hover:scale-105")}><Plus aria-hidden className="size-[18px]" strokeWidth={2.4} /></button>;
          }
          if (date > today) return <span key={date} className={cn(CELL, "bg-soft")} />;
          return <span key={date} className={CELL}><span className="size-[9px] rounded-full bg-[#d3dcf2]" /></span>;
        })}
      </div>
    </section>
  );
}
