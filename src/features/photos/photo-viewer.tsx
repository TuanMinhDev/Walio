"use client";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { ChevronLeft, ChevronRight, ImageOff, ReceiptText, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CategoryTile } from "@/components/category-icon";
import { Button, ButtonLink } from "@/components/ui/button";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDayTitle } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { PhotoDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";

type Props = {
  /** Đã xếp cũ trước mới sau (xem chronological). */
  photos: PhotoDto[];
  startId: number;
  onClose: () => void;
};

/** Vuốt quá chừng này (px), hoặc hất nhanh quá FLICK px/giây, mới đổi ảnh; vuốt ngắn hơn thì ảnh bật về chỗ cũ. */
const SWIPE = 70;
const FLICK = 500;

/** Ảnh mới đi vào theo trục nào và từ phía nào: dir 1 là từ phải (hoặc từ dưới) vào, ảnh cũ ra phía ngược lại. */
type Move = { axis: "x" | "y"; dir: number };
const shift = ({ axis, dir }: Move, sign: number) => {
  const d = dir * sign * (axis === "x" ? 80 : 140);
  return axis === "x" ? { x: d, y: 0 } : { x: 0, y: d };
};
const slide = {
  enter: (move: Move) => ({ ...shift(move, 1), opacity: 0, scale: 0.96 }),
  center: { x: 0, y: 0, opacity: 1, scale: 1 },
  exit: (move: Move) => ({ ...shift(move, -1), opacity: 0, scale: 0.96 }),
};
/** Vuốt đủ xa hoặc đủ nhanh theo một trục thì trả về hướng vuốt (-1 hoặc 1), không thì 0. */
const swipeOf = (offset: number, velocity: number) =>
  Math.abs(offset) > SWIPE || (Math.abs(velocity) > FLICK && Math.sign(velocity) === Math.sign(offset)) ? Math.sign(offset) : 0;

/**
 * Xem ảnh lớn toàn màn, hết ảnh của ngày thì sang ngày kế.
 * Vuốt trái phải (phím ← →) như xem story: sang trái là ảnh mới hơn. Vuốt lên xuống (phím ↓ ↑) như lướt Locket:
 * vuốt lên xem ảnh mới hơn, vuốt xuống xem ảnh cũ hơn, đang ở ảnh cũ nhất mà vuốt xuống thì đóng.
 * Thanh trên cùng chia vạch theo số ảnh của ngày đang xem.
 */
export function PhotoViewer({ photos, startId, onClose }: Props) {
  const today = useToday();
  const ref = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  const [index, setIndex] = useState(() => Math.max(0, photos.findIndex((p) => p.id === startId)));
  const [move, setMove] = useState<Move>({ axis: "x", dir: 1 });
  const [asking, setAsking] = useState(false);
  // Bỏ ảnh xong danh sách ngắn lại: giữ vị trí, không vượt quá ảnh cuối.
  const at = Math.min(index, photos.length - 1);
  const photo = photos[at];

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // Focus vào tiêu đề: không hiện viền focus ở nút đóng, trình đọc màn hình đọc ngày đang xem.
    title.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (!photos.length) ref.current?.close();
  }, [photos.length]);

  const remove = useAction((id: number) => api.delete(`/photos/${id}`), { done: "Đã bỏ ảnh, giao dịch vẫn giữ", onDone: () => setAsking(false) });

  /** step 1 là ảnh mới hơn, -1 là ảnh cũ hơn. Trả về false khi hết ảnh theo hướng đó. */
  const go = (step: number, nextMove: Move = { axis: "x", dir: step }) => {
    const next = at + step;
    if (next < 0 || next >= photos.length) return false;
    setMove(nextMove);
    setIndex(next);
    setAsking(false);
    return true;
  };
  // Vuốt lên thì ảnh mới hơn trồi từ dưới lên, vuốt xuống thì ảnh cũ hơn tụt từ trên xuống.
  const newer = () => go(1, { axis: "y", dir: 1 });
  const older = () => go(-1, { axis: "y", dir: -1 });
  const onDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    if (Math.abs(offset.x) >= Math.abs(offset.y)) {
      const side = swipeOf(offset.x, velocity.x);
      if (side) go(-side);
      return;
    }
    const up = swipeOf(offset.y, velocity.y);
    if (up < 0) newer();
    else if (up > 0 && !older()) ref.current?.close();
  };

  if (!photo) return null;
  const sameDay = photos.filter((p) => p.date === photo.date);
  const inDay = sameDay.findIndex((p) => p.id === photo.id);
  const signed = photo.type === "income" ? `+${formatMoney(photo.amount)}` : `−${formatMoney(photo.amount)}`;
  const arrow = "absolute top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/12 text-white backdrop-blur transition hover:bg-white/25 disabled:opacity-0 md:grid";

  return (
    <dialog
      ref={ref}
      aria-label={`Ảnh ngày ${formatDayTitle(photo.date, today)}`}
      onClose={onClose}
      onKeyDown={(e) => {
        const act = { ArrowRight: () => go(1), ArrowLeft: () => go(-1), ArrowDown: newer, ArrowUp: older }[e.key];
        if (!act) return;
        e.preventDefault();
        act();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#0b0e14] text-white backdrop:bg-black/80"
    >
      <div className="mx-auto flex h-full max-w-[720px] flex-col px-4 pt-[calc(12px+env(safe-area-inset-top))] pb-[calc(16px+env(safe-area-inset-bottom))]">
        <div className="flex gap-1" aria-hidden>
          {sameDay.map((p, i) => (
            <span key={p.id} className={cn("h-1 flex-1 rounded-full transition-colors", i <= inDay ? "bg-white" : "bg-white/25")} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 pt-3">
          <div className="min-w-0">
            <p ref={title} tabIndex={-1} className="font-semibold outline-none">{formatDayTitle(photo.date, today)}</p>
            <p className="text-[13.5px] text-white/60">Ảnh {inDay + 1}/{sameDay.length} trong ngày{photo.kind === "receipt" && " · Hóa đơn"}</p>
          </div>
          <button type="button" aria-label="Đóng" onClick={() => ref.current?.close()} className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20">
            <X className="size-5" />
          </button>
        </div>

        <div className="relative my-4 grid min-h-0 flex-1 place-items-center">
          <button type="button" aria-label="Ảnh trước" disabled={at === 0} onClick={() => go(-1)} className={cn(arrow, "left-2 lg:-left-16")}><ChevronLeft className="size-6" /></button>
          <AnimatePresence initial={false} custom={move} mode="popLayout">
            <motion.figure key={photo.id} custom={move} variants={slide} initial="enter" animate="center" exit="exit"
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              drag dragDirectionLock dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} dragElastic={0.5} onDragEnd={onDragEnd}
              className="grid size-full cursor-grab touch-none place-items-center active:cursor-grabbing">
              <span className="relative block w-fit max-w-full">
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh trên Cloudinary đã có bản cỡ vừa */}
                <img src={photo.large} alt={photo.note || photo.category?.name || "Ảnh"} draggable={false}
                  className="block max-h-[calc(100dvh-310px)] max-w-full rounded-[28px] object-contain shadow-[0_30px_80px_-30px_#000]" />
                {photo.note && (
                  <figcaption className="absolute bottom-4 left-1/2 max-w-[85%] -translate-x-1/2 truncate rounded-full bg-black/50 px-4 py-1.5 text-[15px] font-semibold backdrop-blur-md">
                    {photo.note}
                  </figcaption>
                )}
              </span>
            </motion.figure>
          </AnimatePresence>
          <button type="button" aria-label="Ảnh sau" disabled={at === photos.length - 1} onClick={() => go(1)} className={cn(arrow, "right-2 lg:-right-16")}><ChevronRight className="size-6" /></button>
        </div>

        <div className="grid gap-3 rounded-[24px] bg-white/8 p-3.5 ring-1 ring-white/10">
          <div className="flex items-center gap-3">
            {photo.kind === "receipt"
              ? <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/12"><ReceiptText className="size-5" /></span>
              : <CategoryTile icon={photo.icon ?? photo.category?.icon ?? "tag"} />}
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{photo.category?.name ?? "Không có danh mục"}</p>
              <p className="truncate text-[13.5px] text-white/60">{photo.wallet.name}</p>
            </div>
            <b className={cn("tabular shrink-0 text-[19px]", photo.type === "income" ? "text-emerald-300" : "text-white")}>{signed}</b>
          </div>
          {asking ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="min-w-0 flex-1 text-[14.5px] text-white/80">Bỏ ảnh này? Khoản {photo.type === "income" ? "thu" : "chi"} vẫn giữ.</p>
              <Button size="sm" variant="danger" disabled={remove.pending} onClick={() => remove.run(photo.id)}>{remove.pending ? "Đang bỏ…" : "Bỏ ảnh"}</Button>
              <button type="button" onClick={() => setAsking(false)} className="min-h-10 rounded-xl px-3.5 text-[14.5px] font-semibold text-white/80 hover:bg-white/10">Thôi</button>
            </div>
          ) : (
            <div className="flex gap-2.5">
              <ButtonLink size="sm" variant="light" href={`/giao-dich/${photo.id}/sua`} className="flex-1">Xem giao dịch</ButtonLink>
              <button type="button" onClick={() => setAsking(true)}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-[14.5px] font-semibold text-white inset-ring-[1.5px] inset-ring-white/25 transition-colors hover:bg-white/10">
                <ImageOff aria-hidden className="size-5" />Bỏ ảnh
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
