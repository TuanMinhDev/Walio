import { formatDate, todayIn } from "./dates";
import { formatNumber } from "./money";
import type { AiKind, AiUsageCount } from "./types";

/** Màn Gói của người dùng. */
export const AI_PLAN_PATH = "/goi-ai";
/** Còn từ chừng này lượt trở xuống thì chuông nhắc. */
export const LOW_CREDIT = 5;
/** Đơn vừa được cộng lượt hoặc bị từ chối còn hiện ở chuông trong chừng này ngày. */
export const NEWS_DAYS = 3;

/** "2027-01-01" thành "1/1/2027". */
export function shortDate(date: string) {
  const [y, m, d] = date.split("-");
  return `${Number(d)}/${Number(m)}/${y}`;
}

/** Ngày (dd/mm/yyyy) của một thời điểm, theo múi giờ Việt Nam. */
export const dayOf = (iso: string, timezone = "Asia/Ho_Chi_Minh") => formatDate(todayIn(timezone, new Date(iso)));

/** "17:51 ngày 26/12", theo giờ Việt Nam. */
export function timeOf(iso: string, timezone = "Asia/Ho_Chi_Minh") {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );
  return `${parts.hour}:${parts.minute} ngày ${parts.day}/${parts.month}`;
}

/** Giá mỗi lượt: chia hết thì ghi đúng, không thì ghi gần bằng. */
export function perCredit(price: number, credits: number) {
  const each = price / credits;
  return Number.isInteger(each) ? `${formatNumber(each)}đ/lượt` : `≈${formatNumber(each)}đ/lượt`;
}

/** Gói dùng từ 365 ngày là gói năm, còn lại xếp vào gói tháng. */
export const isYearly = (days: number) => days >= 365;
const isMonth = (days: number) => days >= 28 && days <= 31;

/** Tên gói kèm kỳ hạn ("Pro tháng", "Pro năm") cho đơn mua. Gói dài ngắn khác hoặc tên đã ghi kỳ hạn thì giữ nguyên tên. */
export function planTitle(name: string, days: number) {
  const folded = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  if (/\b(ngay|tuan|thang|nam)\b/.test(folded)) return name;
  if (days >= 365 && days <= 366) return `${name} năm`;
  if (isMonth(days)) return `${name} tháng`;
  return name;
}

/** Mua gói năm thay vì 12 lần gói tháng cùng tên thì đỡ bao nhiêu tiền. Không có gói tháng cùng tên hoặc không rẻ hơn thì null. */
export function yearlySaving(year: { name: string; price: number }, plans: { name: string; price: number; days: number }[]) {
  const key = year.name.trim().toLowerCase();
  const month = plans.find((p) => isMonth(p.days) && p.name.trim().toLowerCase() === key);
  if (!month) return null;
  const amount = month.price * 12 - year.price;
  return amount > 0 ? { amount, percent: Math.round((amount / (month.price * 12)) * 100) } : null;
}

export const KIND_NAMES: Record<AiKind, string> = { voice: "Nói", receipt: "Hóa đơn", assistant: "Trợ lý" };
/** "Nói 8 · Hóa đơn 3 · Trợ lý 1". */
export const usageText = (usage: AiUsageCount) => (Object.keys(KIND_NAMES) as AiKind[]).map((k) => `${KIND_NAMES[k]} ${usage[k]}`).join(" · ");
export const usedTotal = (usage: AiUsageCount) => usage.voice + usage.receipt + usage.assistant;
