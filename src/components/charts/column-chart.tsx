"use client";
import { useState } from "react";
import type { MoneyUnit } from "@/lib/money";
import type { SeriesPoint } from "@/lib/types";
import { axisLabel, niceScale } from "./scale";
import { ChartTooltip } from "./tooltip";
import { useWidth } from "./use-width";

const PAD = { left: 40, right: 4, top: 22, bottom: 26 };
const MAX_BAR = 24;

/** Cột bo tròn ở đầu, chân cột nằm sát trục. */
function bar(x: number, width: number, top: number, base: number) {
  const height = base - top;
  const r = Math.min(4, height, width / 2);
  return height <= 0 ? "" : `M${x} ${base}V${top + r}q0 ${-r} ${r} ${-r}h${width - 2 * r}q${r} 0 ${r} ${r}V${base}Z`;
}

/** both: vẽ cả thu và chi. Không thì chỉ vẽ chi. */
export function ColumnChart({ points, both, unit, label }: { points: SeriesPoint[]; both: boolean; unit: MoneyUnit; label: string }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const height = width < 500 ? 230 : 280;
  const { max, ticks } = niceScale(Math.max(0, ...points.map((p) => Math.max(p.expense, both ? p.income : 0))));
  const y = (v: number) => PAD.top + (1 - v / max) * (height - PAD.top - PAD.bottom);
  const slot = (width - PAD.left - PAD.right) / Math.max(1, points.length);
  const size = Math.min(MAX_BAR, both ? (slot - 14) / 2 : slot - 4);
  const every = points.length > 12 ? (width < 500 ? 5 : 2) : 1;
  const center = (i: number) => PAD.left + slot * (i + 0.5);
  const active = hover === null ? undefined : points[hover];
  return (
    <div ref={ref} className="relative touch-pan-y" style={{ height }} onPointerLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={label} className="block text-[13px]">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-line" />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-mut">{axisLabel(t, unit)}</text>
            </g>
          ))}
          {points.map((p, i) => (
            <g key={p.title} onPointerMove={() => setHover(i)}>
              <rect x={PAD.left + slot * i} y={PAD.top} width={slot} height={height - PAD.top - PAD.bottom} className={hover === i ? "fill-tint" : "fill-transparent"} />
              {both && <path d={bar(center(i) - size - 1, size, y(p.income), y(0))} className="animate-grow-up origin-bottom fill-income [transform-box:fill-box]" style={{ animationDelay: `${i * 40}ms` }} />}
              <path d={bar(both ? center(i) + 1 : center(i) - size / 2, size, y(p.expense), y(0))} className="animate-grow-up origin-bottom fill-expense [transform-box:fill-box]" style={{ animationDelay: `${i * 40 + 60}ms` }} />
              {i % every === 0 && <text x={center(i)} y={height - 6} textAnchor="middle" className="fill-mut">{p.label}</text>}
            </g>
          ))}
        </svg>
      )}
      {active && hover !== null && (
        <ChartTooltip x={center(hover)} width={width} title={active.title} rows={[
          ...(both ? [{ color: "income" as const, label: "Thu", amount: active.income }] : []),
          { color: "expense" as const, label: "Chi", amount: active.expense },
        ]} />
      )}
    </div>
  );
}
