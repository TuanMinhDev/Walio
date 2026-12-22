"use client";
import { useId, useState } from "react";
import type { MoneyUnit } from "@/lib/money";
import { axisLabel, niceScale } from "./scale";
import { ChartTooltip } from "./tooltip";
import { useWidth } from "./use-width";

type Props = {
  /** Tiền chi cộng dồn, phần tử đầu là ngày 1. */
  current: number[];
  previous: number[];
  currentName: string;
  previousName: string;
  budget: number;
  unit: MoneyUnit;
  days: number;
};
const PAD = { left: 40, right: 10, top: 10, bottom: 26 };

export function CumulativeChart({ current, previous, currentName, previousName, budget, unit, days }: Props) {
  const [ref, width] = useWidth();
  const [day, setDay] = useState<number | null>(null);
  const fade = useId();
  const height = width < 500 ? 230 : 270;
  const lastDay = Math.max(days, previous.length);
  const { max, ticks } = niceScale(Math.max(budget, current.at(-1) ?? 0, previous.at(-1) ?? 0));
  const x = (d: number) => PAD.left + ((d - 1) / (lastDay - 1)) * (width - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v / max) * (height - PAD.top - PAD.bottom);
  const line = (values: number[]) => values.map((v, i) => `${i ? "L" : "M"}${x(i + 1).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const end = (values: number[]) => ({ cx: x(values.length), cy: y(values.at(-1) ?? 0) });

  const move = (clientX: number, box: DOMRect) => {
    const ratio = (clientX - box.left - PAD.left) / (width - PAD.left - PAD.right);
    setDay(Math.max(1, Math.min(lastDay, Math.round(ratio * (lastDay - 1)) + 1)));
  };
  const hasPrevious = (previous.at(-1) ?? 0) > 0;
  const rows = day === null ? [] : [
    ...(day <= current.length ? [{ color: "expense" as const, label: currentName, amount: current[day - 1] }] : []),
    ...(hasPrevious && day <= previous.length ? [{ color: "previous" as const, label: previousName, amount: previous[day - 1] }] : []),
  ];
  return (
    <div ref={ref} className="relative touch-pan-y" style={{ height }} onPointerMove={(e) => move(e.clientX, e.currentTarget.getBoundingClientRect())} onPointerLeave={() => setDay(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={`Tiền chi cộng dồn theo ngày, ${currentName.toLowerCase()} so với ${previousName.toLowerCase()}`} className="block text-[13px]">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-line" />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-mut">{axisLabel(t, unit)}</text>
            </g>
          ))}
          {[1, 5, 10, 15, 20, 25, lastDay].map((d) => (
            <text key={d} x={x(d)} y={height - 6} textAnchor={d === 1 ? "start" : d === lastDay ? "end" : "middle"} className="fill-mut">{d}</text>
          ))}
          {budget > 0 && <line x1={PAD.left} x2={width - PAD.right} y1={y(budget)} y2={y(budget)} strokeDasharray="6 4" strokeWidth={1.5} className="stroke-mut" />}
          {hasPrevious && <path d={line(previous)} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-previous" />}
          {hasPrevious && <circle {...end(previous)} r={4} strokeWidth={2} className="fill-previous stroke-white" />}
          {current.length > 0 && (
            <>
              <defs>
                <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--expense)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="var(--expense)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <path d={`${line(current)}L${x(current.length)} ${y(0)}L${x(1)} ${y(0)}Z`} fill={`url(#${fade})`} className="animate-rise" />
              <path d={line(current)} pathLength={1} strokeDasharray="1" fill="none" strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round" className="animate-draw stroke-expense" />
              {/* Điểm hôm nay nhấp nháy nhẹ. */}
              <circle {...end(current)} r={5} className="animate-ping-soft origin-center fill-expense [transform-box:fill-box]" />
              <circle {...end(current)} r={5} strokeWidth={2} className="fill-expense stroke-white" />
            </>
          )}
          {day !== null && <line x1={x(day)} x2={x(day)} y1={PAD.top} y2={height - PAD.bottom} className="stroke-mut" />}
        </svg>
      )}
      {day !== null && rows.length > 0 && <ChartTooltip x={x(day)} width={width} title={`Đến ngày ${day}`} rows={rows} />}
    </div>
  );
}
