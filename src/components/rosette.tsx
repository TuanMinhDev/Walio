import { cn } from "@/lib/cn";

const TURN = Math.PI * 2;

/** Hoa văn guilloche như trên tờ tiền, vẽ bằng công thức. */
function ring(radius: number, amplitude: number, petals: number, copies: number) {
  return Array.from({ length: copies }, (_, copy) => {
    const points = Array.from({ length: 241 }, (_, i) => {
      const angle = (i / 240) * TURN;
      const r = radius + amplitude * Math.sin(petals * angle + (copy * TURN) / copies);
      return `${(100 + r * Math.cos(angle)).toFixed(1)} ${(100 + r * Math.sin(angle)).toFixed(1)}`;
    });
    return `M${points.join("L")}Z`;
  }).join("");
}
function wave(k: number) {
  const points = Array.from({ length: 101 }, (_, i) => {
    const x = i * 4;
    return `${x} ${(50 + 34 * Math.sin(x / 64 + k * 0.16) * Math.cos(x / 150 + k * 0.28) + k * 1.6 - 9).toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}
const ROSETTE = ring(76, 19, 14, 9) + ring(44, 14, 10, 8) + ring(18, 10, 6, 6);
const WAVES = Array.from({ length: 12 }, (_, k) => wave(k)).join("");

/** Đặt một lần trong mỗi khung trang, các nơi khác chỉ tham chiếu tới. */
export function PatternDefs() {
  return (
    <svg aria-hidden className="absolute size-0">
      <symbol id="rosette" viewBox="0 0 200 200"><path d={ROSETTE} fill="none" stroke="currentColor" strokeWidth={0.55} /></symbol>
      <symbol id="waves" viewBox="0 0 400 100" preserveAspectRatio="none"><path d={WAVES} fill="none" stroke="currentColor" strokeWidth={0.7} /></symbol>
    </svg>
  );
}
export function Rosette({ className }: { className?: string }) {
  return <svg aria-hidden viewBox="0 0 200 200" className={cn("pointer-events-none absolute", className)}><use href="#rosette" /></svg>;
}
export function Waves({ className }: { className?: string }) {
  return <svg aria-hidden viewBox="0 0 400 100" preserveAspectRatio="none" className={cn("pointer-events-none absolute", className)}><use href="#waves" /></svg>;
}
