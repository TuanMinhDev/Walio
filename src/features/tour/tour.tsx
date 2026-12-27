"use client";
import { ArrowRight, CircleHelp, Mic, Wallet } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react";
import { Confetti } from "@/components/confetti";
import { Mascot } from "@/components/mascot";
import { Button } from "@/components/ui/button";
import { useUser } from "@/components/user-provider";
import { cn } from "@/lib/cn";
import { placeTip, scrollFor, TIP_HEIGHT, type Box, type Size, type TipPlace } from "@/lib/tour";
import { TOUR_STEPS, type TourStep } from "./steps";
import { closeTour, hasNewUser, openTour, takeNewUser, useTour } from "./tour-store";

const DIM = "#070d22bd";
/** Viền sáng quanh chỗ được chỉ, ngoài cùng là một lớp bóng rất rộng phủ tối phần còn lại của màn. */
const SPOTLIGHT = `0 0 0 2px #fff, 0 0 0 7px #8fe3ff59, 0 0 28px 8px #6fd3ff73, 0 0 0 200vmax ${DIM}`;
/** Khoảng chừa sáng thêm quanh chỗ được chỉ. */
const PAD = 6;
const CARD_MAX = 330;
const WIDE = "(min-width: 768px)";
/** Người mới đăng ký: chờ phần đầu hiện xong, và chờ các tấm khác (thiệp sinh nhật...) đóng rồi mới chào. */
const HELLO_CHECK_MS = 700;
const PARTY_MS = 2200;
const HELLO_POINTS = [
  { icon: Mic, text: "Nói hay chụp hóa đơn là ghi xong" },
  { icon: Wallet, text: "Xem tiền trong từng ví" },
  { icon: CircleHelp, text: "Quên thì bấm nút ? cạnh chuông" },
];

type Target = Box & { radius: number };

/** Chỗ đang hiện của một bước. Cùng key có thể có hai chỗ (thanh dưới và menu trái), lấy chỗ không bị ẩn. */
function targetOf(key: string) {
  return [...document.querySelectorAll<HTMLElement>(`[data-tour="${key}"]`)].find((el) => el.getClientRects().length > 0) ?? null;
}

const visibleSteps = () => TOUR_STEPS.filter((step) => targetOf(step.key));

function measure(el: HTMLElement): Target {
  const r = el.getBoundingClientRect();
  const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 18;
  return { left: r.left, top: r.top, width: r.width, height: r.height, radius: Math.min(radius, r.width / 2, r.height / 2) };
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.5;
const same = (a: Target | null, b: Target | null) =>
  a === b || (!!a && !!b && near(a.left, b.left) && near(a.top, b.top) && near(a.width, b.width) && near(a.height, b.height) && a.radius === b.radius);

const cardWidth = (view: Size) => Math.min(CARD_MAX, view.width - 32);

function tailStyle(place: TipPlace): CSSProperties {
  if (place.side === "right") return { left: -7, top: place.tail - 9 };
  return place.side === "below" ? { top: -7, left: place.tail - 9 } : { bottom: -7, left: place.tail - 9 };
}

/**
 * Lớp hướng dẫn ở Tổng quan: màn tối lại, chừa sáng từng chỗ một, robot trợ lý cầm thẻ giải thích.
 * Người vừa đăng ký trên máy này thì tự mở, bắt đầu bằng lời chào. Nút ? cạnh chuông mở lại bất cứ lúc nào.
 * Làm xong thì có pháo giấy nhỏ rồi trở lại app.
 */
export function Tour() {
  const { open, hello } = useTour();
  const [party, setParty] = useState(false);
  useEffect(() => {
    if (!hasNewUser()) return;
    // Lấy dấu trong lúc hẹn giờ, không lấy ngay: chế độ dev chạy effect hai lần, lần đầu bị hủy.
    const timer = setInterval(() => {
      if (document.querySelector("dialog[open]")) return;
      clearInterval(timer);
      if (takeNewUser()) openTour(true);
    }, HELLO_CHECK_MS);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!party) return;
    const timer = setTimeout(() => setParty(false), PARTY_MS);
    return () => clearTimeout(timer);
  }, [party]);
  // Rời Tổng quan khi đang hướng dẫn (nút quay lại của trình duyệt): đóng hẳn, để lời mời Face ID và bong bóng trợ lý hiện lại được.
  useEffect(() => closeTour, []);
  const end = (finished: boolean) => {
    closeTour();
    if (finished) setParty(true);
  };
  return (
    <>
      {open && <TourLayer hello={hello} onEnd={end} />}
      {party && <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-56"><Confetti /></div>}
    </>
  );
}

/** Một <dialog> phủ cả màn: có sẵn chặn bấm vào app phía dưới, bẫy focus và phím Esc. */
function TourLayer({ hello, onEnd }: { hello: boolean; onEnd: (finished: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const [steps, setSteps] = useState<TourStep[]>(() => (hello ? [] : visibleSteps()));
  const [at, setAt] = useState(hello ? -1 : 0);
  const [target, setTarget] = useState<Target | null>(null);
  const [view, setView] = useState<Size>({ width: 390, height: 844 });
  const [cardHeight, setCardHeight] = useState(TIP_HEIGHT);
  const step = at >= 0 ? steps[at] : undefined;

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    // Khóa cuộn bằng tay trong lúc hướng dẫn. Trang vẫn tự cuộn tới chỗ đang chỉ được.
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    if (!hello && !steps.length) onEnd(false);
  }, [hello, steps.length, onEnd]);

  useEffect(() => {
    primary.current?.focus({ preventScroll: true });
  }, [at]);

  // Theo chỗ đang chỉ từng khung hình: trang đang cuộn, phần đầu đang trượt vào hay xoay màn thì lỗ sáng và thẻ vẫn bám đúng chỗ.
  useEffect(() => {
    if (!step) return;
    const viewNow = (): Size => ({ width: ref.current?.clientWidth || innerWidth, height: ref.current?.clientHeight || innerHeight });
    const first = targetOf(step.key);
    if (first) {
      const size = viewNow();
      const delta = scrollFor(measure(first), size, { width: cardWidth(size), height: TIP_HEIGHT });
      if (delta) window.scrollBy({ top: delta, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    let frame = 0;
    const tick = () => {
      const found = targetOf(step.key);
      const next = found && measure(found);
      setTarget((prev) => (same(prev, next) ? prev : next));
      const size = viewNow();
      setView((prev) => (prev.width === size.width && prev.height === size.height ? prev : size));
      if (card.current) setCardHeight(card.current.offsetHeight);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step]);

  const next = () => (at < steps.length - 1 ? setAt(at + 1) : onEnd(true));
  const back = () => at > 0 && setAt(at - 1);
  const begin = () => {
    const found = visibleSteps();
    if (!found.length) return onEnd(false);
    setSteps(found);
    setAt(0);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (at < 0) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      next();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      back();
    }
  };

  const width = cardWidth(view);
  const place = target ? placeTip(target, view, { width, height: cardHeight }) : null;
  const last = at === steps.length - 1;
  // Nút nhỏ thì thêm vòng tròn nhấp nháy cho dễ thấy.
  const small = target && target.width <= 90 && target.height <= 72;
  const ring = target ? Math.max(target.width, target.height) + 8 : 0;
  // Robot ngồi ở góc trên của thẻ, phía xa mũi nhọn để khỏi che chỗ đang chỉ.
  const robotLeft = place?.side === "below" && place.tail > width / 2;
  const wide = matchMedia(WIDE).matches;

  return (
    <dialog
      ref={ref}
      aria-labelledby="tour-title"
      onCancel={(e) => {
        e.preventDefault();
        onEnd(false);
      }}
      onClose={(e) => e.target === e.currentTarget && onEnd(false)}
      onKeyDown={onKeyDown}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none touch-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      {at < 0 ? (
        <Hello primary={primary} onBegin={begin} onLater={() => onEnd(false)} />
      ) : (
        <>
          {target ? (
            // Đặt thẳng theo chỗ đo được mỗi khung hình để luôn khớp khi trang đang cuộn. Đổi bước thì thu vào một nhịp.
            <div key={at} aria-hidden className="animate-spot pointer-events-none absolute"
              style={{ left: target.left - PAD, top: target.top - PAD, width: target.width + PAD * 2, height: target.height + PAD * 2, borderRadius: target.radius + PAD, boxShadow: SPOTLIGHT }} />
          ) : (
            <div aria-hidden className="absolute inset-0" style={{ background: DIM }} />
          )}
          {small && (
            <span aria-hidden className="animate-ping-soft pointer-events-none absolute rounded-full ring-2 ring-white"
              style={{ left: target.left + target.width / 2 - ring / 2, top: target.top + target.height / 2 - ring / 2, width: ring, height: ring }} />
          )}
          {step && (
            <div ref={card} aria-live="polite" className="absolute"
              style={{ left: place?.left ?? (view.width - width) / 2, top: place?.top ?? (view.height - cardHeight) / 2, width }}>
              <motion.div key={at} initial={{ opacity: 0, y: place?.side === "above" ? -10 : 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="relative rounded-[22px] bg-white px-4 pt-4 pb-3.5 shadow-[0_24px_50px_-18px_#000a]">
                {place && <span aria-hidden className="absolute size-[18px] rotate-45 rounded-[3px] bg-white" style={tailStyle(place)} />}
                <motion.span aria-hidden initial={{ y: -16, scale: 0.7, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 13, delay: 0.05 }}
                  className={cn("absolute -top-10", robotLeft ? "left-3" : "right-3")}>
                  <Mascot size={54} className="drop-shadow-[0_6px_8px_#0006]" />
                </motion.span>
                <div className="mb-2 flex items-center gap-2">
                  <span aria-hidden className="flex gap-1">
                    {steps.map((s, i) => <i key={s.key} className={cn("h-1.5 rounded-full", i === at ? "w-[18px] bg-primary" : i < at ? "w-1.5 bg-primary/45" : "w-1.5 bg-track")} />)}
                  </span>
                  <span className="tabular text-[12.5px] font-medium text-mut">{at + 1}/{steps.length}</span>
                </div>
                <h2 id="tour-title" className="text-[17px] leading-snug">{step.title}</h2>
                <p className="mt-1 text-[14.5px] leading-relaxed text-mut">{wide && step.wide ? step.wide : step.text}</p>
                <div className="mt-3.5 flex items-center gap-2">
                  {!last && <button type="button" onClick={() => onEnd(false)} className="min-h-10 rounded-lg px-1 text-[14.5px] font-medium text-mut hover:text-ink">Bỏ qua</button>}
                  <span className="flex-1" />
                  {at > 0 && <Button size="sm" variant="light" onClick={back}>Quay lại</Button>}
                  <Button ref={primary} size="sm" onClick={next}>{last ? "Xong, bắt đầu thôi" : <>Tiếp<ArrowRight aria-hidden /></>}</Button>
                </div>
              </motion.div>
            </div>
          )}
        </>
      )}
    </dialog>
  );
}

/** Lời chào cho người mới đăng ký: robot vẫy tay gọi tên, kể ba điều chính, rồi hỏi có muốn đi một vòng không. */
function Hello({ primary, onBegin, onLater }: { primary: RefObject<HTMLButtonElement | null>; onBegin: () => void; onLater: () => void }) {
  const user = useUser();
  return (
    <div className="absolute inset-0 grid place-items-center p-4" style={{ background: DIM }}>
      <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}
        className="relative mt-12 w-full max-w-[360px] rounded-[28px] bg-white px-5 pt-16 pb-5 text-center shadow-[0_30px_60px_-20px_#000c]">
        <span className="absolute -top-14 left-1/2 -translate-x-1/2"><Mascot size={104} wave className="drop-shadow-[0_8px_12px_#0006]" /></span>
        <h2 id="tour-title" className="text-[23px] leading-tight font-bold break-words">Chào {user.name}!</h2>
        <p className="mt-2 text-[15.5px] leading-relaxed text-mut">Mình là trợ lý của bạn. Mình dẫn bạn đi một vòng quanh app, chừng 1 phút thôi.</p>
        <ul className="mt-4 grid gap-2 text-left">
          {HELLO_POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2.5 rounded-2xl bg-soft px-3 py-2.5 text-[14.5px]"><Icon aria-hidden className="size-4 shrink-0 text-primary" />{text}</li>
          ))}
        </ul>
        <div className="mt-5 grid grid-cols-[1fr_1.4fr] gap-2.5">
          <Button variant="light" onClick={onLater}>Để sau</Button>
          <Button ref={primary} onClick={onBegin}>Bắt đầu<ArrowRight aria-hidden /></Button>
        </div>
      </motion.div>
    </div>
  );
}
