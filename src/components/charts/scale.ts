import type { MoneyUnit } from "@/lib/money";

const TARGET_LINES = 4;

/** Chọn bước chia tròn (1, 2, 2,5, 5 nhân lũy thừa 10) để trục có khoảng 4 vạch. */
export function niceScale(largest: number) {
  const value = Math.max(largest, 1000);
  const power = 10 ** Math.floor(Math.log10(value / TARGET_LINES));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => value / s <= TARGET_LINES)!;
  const max = Math.ceil(value / step) * step;
  return { max, ticks: Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step) };
}

export const axisLabel = (amount: number, unit: MoneyUnit) => (amount / unit.size).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
