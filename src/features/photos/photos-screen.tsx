"use client";
import { motion } from "motion/react";
import { Camera, ImageUp } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { MonthSwitcher } from "@/components/month-switcher";
import { Columns, Page, SectionHead } from "@/components/page";
import { Sticker } from "@/components/sticker";
import { Button, TextButton } from "@/components/ui/button";
import { LoadError, Loading } from "@/components/ui/empty";
import { useToday } from "@/components/user-provider";
import { cn } from "@/lib/cn";
import { daysInMonth, formatDayMonth, formatDayTitle, monthOf, weekdayOf } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { PhotoDto, PhotoMonth } from "@/lib/types";
import { useMomentCapture } from "./moment-sheet";
import { PhotoViewer } from "./photo-viewer";
import { chronological, usePhotoMonth } from "./use-photos";

const WEEK = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const pad = (n: number) => String(n).padStart(2, "0");
/** Nhãn ngắn dưới số ngày: Hôm nay, Hôm qua, hoặc thứ (T2…CN). */
function shortDay(date: string, today: string) {
  const title = formatDayTitle(date, today);
  return title.startsWith("Hôm") ? title.split(",")[0] : WEEK[(weekdayOf(date) + 6) % 7];
}
const spentOf = (photos: PhotoDto[]) => photos.reduce((sum, p) => sum + (p.type === "expense" ? p.amount : 0), 0);

/** Lịch tháng: ô ngày có ảnh thì phủ ảnh mới nhất của ngày, nhiều ảnh thì có số ở góc. */
function Calendar({ month, today, days, head, onOpen }: { month: string; today: string; days: PhotoMonth["days"]; head: ReactNode; onOpen: (id: number) => void }) {
  const byDate = new Map(days.map((d) => [d.date, d.photos]));
  // Tuần bắt đầu từ thứ Hai: Chủ nhật (0) đứng cuối.
  const lead = (weekdayOf(`${month}-01`) + 6) % 7;
  const cells = [...Array.from({ length: lead }, () => null), ...Array.from({ length: daysInMonth(month) }, (_, i) => i + 1)];
  return (
    <section aria-label="Lịch ảnh">
      {head}
      <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
        {WEEK.map((w) => <span key={w} className="pb-1 text-center text-[12.5px] font-semibold text-mut">{w}</span>)}
        {cells.map((day, i) => {
          if (day === null) return <span key={`trống-${i}`} />;
          const date = `${month}-${pad(day)}`;
          const photos = byDate.get(date);
          const isToday = date === today;
          if (!photos) {
            return (
              <span key={date} className={cn("grid aspect-square place-items-center rounded-[14px] bg-soft/70 text-[13px] text-mut sm:rounded-2xl sm:text-[14px]",
                date > today && "opacity-40", isToday && "bg-tint font-bold text-primary ring-2 ring-primary")}>
                {day}
              </span>
            );
          }
          const oldest = photos[photos.length - 1];
          return (
            <motion.button key={date} type="button" onClick={() => onOpen(oldest.id)}
              aria-label={`${formatDayMonth(date)}: ${photos.length} ảnh, chi ${formatMoney(spentOf(photos))}`}
              initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.min(day * 0.012, 0.3), type: "spring", stiffness: 300, damping: 26 }}
              whileHover={{ y: -3, scale: 1.05 }} whileTap={{ scale: 0.94 }}
              className={cn("relative aspect-square overflow-hidden rounded-[14px] bg-ink shadow-[0_8px_18px_-10px_#0f172a80] sm:rounded-2xl", isToday ? "ring-[2.5px] ring-primary" : "ring-2 ring-white")}>
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ do Cloudinary cắt sẵn */}
              <img src={photos[0].thumb} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
              <span className="absolute inset-0 bg-linear-to-b from-black/45 via-transparent to-transparent" />
              <b className="absolute top-1 left-1.5 text-[11.5px] text-white drop-shadow sm:top-1.5 sm:left-2 sm:text-[13px]">{day}</b>
              {photos.length > 1 && (
                <span className="absolute right-1 bottom-1 rounded-full bg-black/55 px-1.5 text-[10.5px] leading-[18px] font-bold text-white backdrop-blur sm:text-[11.5px]">+{photos.length - 1}</span>
              )}
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

/** Các ngày có ảnh, mới nhất trước: tiêu đề ngày, tổng chi và hàng ảnh nhỏ. */
const FIRST_DAYS = 6;

function DayList({ month, today, onOpen, onCapture }: { month: PhotoMonth; today: string; onOpen: (id: number) => void; onCapture: () => void }) {
  const [all, setAll] = useState(false);
  if (!month.days.length) {
    return (
      <section className="grid justify-items-center gap-3 py-8 text-center">
        <Sticker name="ui-camera" size={64} className="animate-pop" />
        <h2>Tháng này chưa có ảnh</h2>
        <p className="max-w-[30em] text-mut">Chụp món bạn vừa mua hay vừa ăn rồi gõ số tiền, ảnh sẽ nằm đúng ngày trên lịch. Ảnh hóa đơn đã lưu cũng hiện ở đây.</p>
        <Button onClick={onCapture}><Camera aria-hidden />Chụp món</Button>
      </section>
    );
  }
  return (
    <section>
      <SectionHead title="Từng ngày" />
      <ul className="mt-2 grid gap-3.5">
        {(all ? month.days : month.days.slice(0, FIRST_DAYS)).map(({ date, photos }) => (
          <li key={date} className="flex gap-3">
            <div className="w-14 shrink-0 pt-1 text-center">
              <b className="block text-[22px] leading-none text-strong">{Number(date.slice(8))}</b>
              <small className="text-[12px] whitespace-nowrap text-mut">{shortDay(date, today)}</small>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] text-mut">{photos.length} ảnh{spentOf(photos) > 0 && ` · ${formatMoney(spentOf(photos))}`}</p>
              <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1">
                {chronological(photos).map((p) => (
                  <motion.button key={p.id} type="button" onClick={() => onOpen(p.id)} whileHover={{ y: -3 }} whileTap={{ scale: 0.94 }}
                    aria-label={`${p.note || p.category?.name || "Ảnh"}, ${formatMoney(p.amount)}`}
                    className="relative size-16 shrink-0 overflow-hidden rounded-[16px] bg-soft ring-1 ring-line">
                    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ do Cloudinary cắt sẵn */}
                    <img src={p.thumb} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-black/60 to-transparent px-1.5 pt-3 pb-1 text-[10.5px] font-semibold text-white">
                      {formatMoney(p.amount)}
                    </span>
                  </motion.button>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {!all && month.days.length > FIRST_DAYS && (
        <TextButton className="mt-2" onClick={() => setAll(true)}>Xem thêm {month.days.length - FIRST_DAYS} ngày</TextButton>
      )}
    </section>
  );
}

/** Ảnh theo ngày: lịch tháng ảnh món và ảnh hóa đơn, bấm một ngày để xem lớn và vuốt qua lại. */
export function PhotosScreen() {
  const today = useToday();
  const thisMonth = monthOf(today);
  const [month, setMonth] = useState(thisMonth);
  const [viewing, setViewing] = useState<number | null>(null);
  const { data, error, refetch } = usePhotoMonth(month);
  const moment = useMomentCapture();
  const ready = data?.month === month ? data : undefined;
  const all = useMemo(() => (ready ? chronological(ready.days.flatMap((d) => d.photos)) : []), [ready]);
  const switcher = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <MonthSwitcher month={month} max={thisMonth} onChange={(m) => { setMonth(m); setViewing(null); }} />
      {ready && ready.count > 0 && <span className="text-[14px] font-semibold text-mut">{ready.days.length} ngày có ảnh</span>}
    </div>
  );
  const subtitle = !ready ? "Đang tải" : ready.count ? `${ready.count} ảnh trong tháng · đã chi ${formatMoney(ready.spent)}` : "Mỗi ngày một tấm, xem lại tiền đã đi đâu";

  return (
    <Page title="Ảnh" subtitle={subtitle}
      actions={<>
        <Button onClick={moment.open}><Camera aria-hidden />Chụp món</Button>
        <Button variant="light" aria-label="Chọn ảnh có sẵn" className="max-sm:px-3" onClick={moment.pick}><ImageUp aria-hidden /><span className="max-sm:hidden">Chọn ảnh</span></Button>
      </>}>
      {!ready ? (
        <section>{switcher}<div className="mt-4">{error ? <LoadError error={error} onRetry={refetch} /> : <Loading rows={5} />}</div></section>
      ) : (
        <Columns className="lg:grid-cols-[1.25fr_1fr]">
          <Calendar month={month} today={today} days={ready.days} onOpen={setViewing} head={switcher} />
          <DayList month={ready} today={today} onOpen={setViewing} onCapture={moment.open} />
        </Columns>
      )}
      {viewing !== null && all.length > 0 && <PhotoViewer photos={all} startId={viewing} onClose={() => setViewing(null)} />}
      {moment.element}
    </Page>
  );
}
