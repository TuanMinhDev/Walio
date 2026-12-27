import { formatDate, todayIn } from "./dates";
import { formatNumber } from "./money";
import type { AiKind, AiUsageCount } from "./types";

/** Màn Gói AI của người dùng. */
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

export const KIND_NAMES: Record<AiKind, string> = { voice: "Nói", receipt: "Hóa đơn", assistant: "Trợ lý" };
/** "Nói 8 · Hóa đơn 3 · Trợ lý 1". */
export const usageText = (usage: AiUsageCount) => (Object.keys(KIND_NAMES) as AiKind[]).map((k) => `${KIND_NAMES[k]} ${usage[k]}`).join(" · ");
export const usedTotal = (usage: AiUsageCount) => usage.voice + usage.receipt + usage.assistant;
