import { AI_PLAN_PATH, dayOf, LOW_CREDIT, shortDate } from "@/lib/ai-plans";
import { TIER_NAMES } from "@/lib/plans";
import type { AiCreditBrief } from "@/lib/types";
import type { Notice } from "../overview/notices";

/** Thông báo về gói và lượt AI ở chuông Tổng quan: đơn vừa được duyệt hoặc bị từ chối, còn ít lượt AI hoặc đã hết. */
export function aiNotices(credit: AiCreditBrief | undefined): Notice[] {
  if (!credit) return [];
  const notices: Notice[] = credit.news.map((o) => {
    const until = o.expiresAt ? `Dùng tới ${dayOf(o.expiresAt)}.` : "";
    if (o.status === "rejected") {
      return { key: `ai-${o.id}`, tone: "danger", sticker: "ui-warning", href: AI_PLAN_PATH, title: `Đơn ${o.name} chưa được duyệt`, text: o.note || "Bấm để xem lại đơn" };
    }
    if (o.tier) {
      const title = o.gift ? `Admin tặng bạn ${o.days} ngày gói ${TIER_NAMES[o.tier]}` : `Đã bật ${o.name}`;
      const text = o.gift ? (o.note ? `“${o.note}” ${until}` : until) : `Admin đã xác nhận chuyển khoản. ${until}`;
      return { key: `ai-${o.id}`, tone: "good", sticker: "ui-sparkles", href: AI_PLAN_PATH, title, text };
    }
    if (o.gift) return { key: `ai-${o.id}`, tone: "good", sticker: "ui-sparkles", href: AI_PLAN_PATH, title: `Admin tặng bạn ${o.credits} lượt AI`, text: o.note ? `“${o.note}” ${until}` : until };
    return { key: `ai-${o.id}`, tone: "good", sticker: "ui-sparkles", href: AI_PLAN_PATH, title: `Đã cộng ${o.credits} lượt AI`, text: `Admin đã xác nhận ${o.name}. ${until}` };
  });
  if (!credit.unlimited && credit.left <= LOW_CREDIT) {
    const when = `Lượt mới có vào ${shortDate(credit.resetOn)}. Bấm để xem các gói.`;
    notices.push(
      credit.left === 0
        ? { key: "ai-out", tone: "danger", sticker: "ui-robot", href: AI_PLAN_PATH, title: "Đã hết lượt AI", text: credit.freeQuota > 0 ? when : "Gói của bạn chưa có lượt AI hoặc đã hết hạn. Bấm để xem các gói." }
        : { key: "ai-low", tone: "warn", sticker: "ui-robot", href: AI_PLAN_PATH, title: `Còn ${credit.left} lượt AI tháng này`, text: when },
    );
  }
  return notices;
}
