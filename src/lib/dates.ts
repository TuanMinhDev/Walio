/** Ngày luôn là chuỗi YYYY-MM-DD, tháng là YYYY-MM. Không dùng giờ để tránh lệch múi giờ. */
const WEEKDAYS = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const pad = (n: number) => String(n).padStart(2, "0");

export const todayIn = (timezone: string, now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** Lúc 0 giờ hôm nay ở múi giờ timezone, ví dụ để đếm việc đã làm trong ngày. */
export function dayStartIn(timezone: string, now = new Date()) {
  const midnightUtc = new Date(`${todayIn(timezone, now)}T00:00:00.000Z`);
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: timezone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(midnightUtc);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)!.value);
  const offset = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second")) - midnightUtc.getTime();
  return new Date(midnightUtc.getTime() - offset);
}

export const monthOf = (date: string) => date.slice(0, 7);
export const toDbDate = (date: string) => new Date(`${date}T00:00:00.000Z`);
export const fromDbDate = (date: Date) => date.toISOString().slice(0, 10);

export function isRealDate(date: string) {
  const d = toDbDate(date);
  return !Number.isNaN(d.getTime()) && fromDbDate(d) === date;
}

export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addMonths(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

export const monthRange = (month: string) => ({
  from: `${month}-01`,
  to: `${month}-${pad(daysInMonth(month))}`,
});

/** Số ngày đã qua của tháng, tính cả hôm nay. Tháng cũ là cả tháng, tháng tương lai là 0. */
export function daysPassed(month: string, today: string) {
  if (month < monthOf(today)) return daysInMonth(month);
  return month > monthOf(today) ? 0 : Number(today.slice(8));
}

export const weekdayOf = (date: string) => toDbDate(date).getUTCDay();
export const formatDate = (date: string) => date.split("-").reverse().join("/");
export const formatDayMonth = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;
export const formatMonth = (month: string) => `tháng ${Number(month.slice(5))}/${month.slice(0, 4)}`;

export function formatDayTitle(date: string, today: string) {
  const diff = (toDbDate(today).getTime() - toDbDate(date).getTime()) / 86_400_000;
  const name = diff === 0 ? "Hôm nay" : diff === 1 ? "Hôm qua" : WEEKDAYS[weekdayOf(date)];
  return `${name}, ${formatDayMonth(date)}`;
}

export function addDays(date: string, delta: number) {
  const d = toDbDate(date);
  d.setUTCDate(d.getUTCDate() + delta);
  return fromDbDate(d);
}
/** "thứ ba", "chủ nhật" */
export const weekdayName = (date: string) => WEEKDAYS[weekdayOf(date)].toLowerCase();
