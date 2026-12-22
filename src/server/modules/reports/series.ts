import { addMonths, daysInMonth, daysPassed, formatDayMonth, formatMonth, monthRange, weekdayOf } from "@/lib/dates";
import type { Period, SeriesPoint } from "@/lib/types";
import { reportRepo, type Flow } from "./repo";

const MONTHS_SHOWN = 6;
const YEARS_SHOWN = 5;
const EMPTY: Flow = { income: 0, expense: 0 };
const sum = (flows: Flow[]): Flow =>
  flows.reduce((a, b) => ({ income: a.income + b.income, expense: a.expense + b.expense }), EMPTY);
const dayOf = (month: string, day: number) => `${month}-${String(day).padStart(2, "0")}`;

/** Chia tháng thành các tuần bắt đầu từ thứ hai. */
export function weeksOfMonth(month: string) {
  const weeks: { from: number; to: number }[] = [];
  for (let day = 1; day <= daysInMonth(month); day++) {
    if (day === 1 || weekdayOf(dayOf(month, day)) === 1) weeks.push({ from: day, to: day });
    weeks[weeks.length - 1].to = day;
  }
  return weeks;
}

async function daySeries(userId: number, month: string, today: string): Promise<SeriesPoint[]> {
  const { from, to } = monthRange(month);
  const flows = await reportRepo.byDay(userId, from, to);
  return Array.from({ length: daysPassed(month, today) }, (_, i) => {
    const date = dayOf(month, i + 1);
    return { label: String(i + 1), title: `Ngày ${formatDayMonth(date)}`, ...(flows.get(date) ?? EMPTY) };
  });
}

async function weekSeries(userId: number, month: string, today: string): Promise<SeriesPoint[]> {
  const { from, to } = monthRange(month);
  const flows = await reportRepo.byDay(userId, from, to);
  return weeksOfMonth(month)
    .filter((w) => w.from <= daysPassed(month, today))
    .map((w) => {
      const days = Array.from({ length: w.to - w.from + 1 }, (_, i) => flows.get(dayOf(month, w.from + i)) ?? EMPTY);
      const label = `${w.from}–${w.to}`;
      return { label, title: `Từ ${label} ${formatMonth(month)}`, ...sum(days) };
    });
}

async function monthSeries(userId: number, month: string): Promise<SeriesPoint[]> {
  const months = Array.from({ length: MONTHS_SHOWN }, (_, i) => addMonths(month, i - MONTHS_SHOWN + 1));
  const flows = await reportRepo.byMonth(userId, monthRange(months[0]).from, monthRange(month).to);
  return months.map((m) => ({ label: `T${Number(m.slice(5))}`, title: `Tháng ${Number(m.slice(5))}/${m.slice(0, 4)}`, ...(flows.get(m) ?? EMPTY) }));
}

/** Tối đa 5 năm gần nhất, bỏ những năm đầu chưa có dữ liệu. */
async function yearSeries(userId: number, month: string): Promise<SeriesPoint[]> {
  const last = Number(month.slice(0, 4));
  const flows = await reportRepo.byMonth(userId, `${last - YEARS_SHOWN + 1}-01-01`, `${last}-12-31`);
  const years = Array.from({ length: YEARS_SHOWN }, (_, i) => String(last - YEARS_SHOWN + 1 + i)).map((year) => ({
    label: year,
    title: `Năm ${year}`,
    ...sum([...flows].filter(([m]) => m.startsWith(year)).map(([, f]) => f)),
  }));
  const first = years.findIndex((y) => y.income || y.expense);
  return years.slice(first === -1 ? YEARS_SHOWN - 1 : first);
}

export function getSeries(userId: number, period: Period, month: string, today: string) {
  if (period === "day") return daySeries(userId, month, today);
  if (period === "week") return weekSeries(userId, month, today);
  return period === "month" ? monthSeries(userId, month) : yearSeries(userId, month);
}
