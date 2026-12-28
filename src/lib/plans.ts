import type { PlanTier, UserPlan } from "./types";

export const TIERS: PlanTier[] = ["plus", "pro", "max"];
export const TIER_NAMES: Record<PlanTier, string> = { plus: "Plus", pro: "Pro", max: "Max" };
/** Lượt AI mỗi tháng của từng gói, dùng khi admin tặng gói mà chưa có gói tháng cùng hạng đang bán. */
export const TIER_AI: Record<PlanTier, number> = { plus: 200, pro: 500, max: 1200 };
/** Những gì mỗi gói có, hiện trên thẻ gói. */
export const TIER_PERKS: Record<PlanTier, string[]> = {
  plus: ["Ghi sổ đủ: ví, ngân sách, mục tiêu, khoản nợ, báo cáo", "Lưu ảnh vào Lưu trữ", "Nói để ghi thu chi"],
  pro: ["Mọi thứ của Plus", "Chụp hóa đơn, chia tiền với bạn bè", "Nói để điều khiển: tạo ví, chuyển tiền, góp mục tiêu", "Trợ lý hỏi đáp về tiền của bạn"],
  max: ["Mọi thứ của Pro", "Nhiều lượt AI nhất, cho người dùng AI mỗi ngày"],
};

/** Người mới đăng ký được dùng thử gói Pro trong chừng này ngày, với ít lượt AI hơn gói thật. */
export const TRIAL_TIER: PlanTier = "pro";
export const TRIAL_DAYS = 7;
export const TRIAL_AI = 30;
/** Gói còn từ chừng này ngày trở xuống thì nhắc gia hạn. */
export const RENEW_DAYS = 3;
const DAY_MS = 86_400_000;

export const EXPIRED_MESSAGE = "Gói của bạn đã hết hạn nên chưa ghi thêm được. Sổ cũ vẫn xem và xuất được, gia hạn ở mục Gói để ghi tiếp.";

/** Việc chỉ gói Pro và Max có. */
export type ProFeature = "receipt" | "split" | "voiceActions" | "assistant";
export const FEATURE_NAMES: Record<ProFeature, string> = {
  receipt: "Đọc hóa đơn bằng AI",
  split: "Chia tiền hóa đơn",
  voiceActions: "Nói để tạo ví, chuyển tiền, góp mục tiêu hay sửa khoản đã ghi",
  assistant: "Trợ lý AI",
};
const PRO: PlanTier[] = ["pro", "max"];
const FEATURE_TIERS: Record<ProFeature, PlanTier[]> = { receipt: PRO, split: PRO, voiceActions: PRO, assistant: PRO };

export const canUse = (plan: UserPlan, feature: ProFeature) => plan.active && plan.tier !== null && FEATURE_TIERS[feature].includes(plan.tier);
export const lockMessage = (feature: ProFeature) => `${FEATURE_NAMES[feature]} có trong gói Pro và Max. Nâng gói ở mục Gói nhé.`;

type PlanRow = { planTier: PlanTier | null; planUntil: Date | null; planTrial: boolean };

/** Gói của một tài khoản, đọc từ dòng users. Còn hạn tính tới lúc now. */
export const planOf = (row: PlanRow, now = new Date()): UserPlan => ({
  tier: row.planTier,
  until: row.planUntil?.toISOString() ?? null,
  trial: row.planTrial,
  active: row.planTier !== null && row.planUntil !== null && row.planUntil > now,
});

/** Số ngày còn lại, làm tròn lên: còn vài giờ cũng là còn 1 ngày. */
export const daysLeft = (until: string, now = new Date()) => Math.max(0, Math.ceil((Date.parse(until) - now.getTime()) / DAY_MS));

/** "Pro", "Dùng thử Pro". */
export const planName = (plan: Pick<UserPlan, "tier" | "trial">) => (plan.tier ? `${plan.trial ? "Dùng thử " : ""}${TIER_NAMES[plan.tier]}` : "Chưa có gói");

/**
 * Hạn mới khi kích hoạt một gói.
 * Cùng hạng còn hạn (kể cả đang dùng thử): nối tiếp vào hạn cũ.
 * Khác hạng, gói cũ đã trả tiền và còn hạn: thời gian còn lại đổi sang gói mới theo tỉ lệ giá mỗi ngày
 * (ratio = giá ngày gói cũ / giá ngày gói mới: lên gói đắt hơn thì ít ngày hơn), rồi cộng số ngày vừa mua.
 * Đang dùng thử mà chọn hạng khác, hay đã hết hạn: tính từ bây giờ.
 */
export function renewedUntil(current: PlanRow, next: { tier: PlanTier; days: number }, ratio: number, now = new Date()) {
  const { planTier, planUntil, planTrial } = current;
  const left = planTier && planUntil && planUntil > now ? planUntil.getTime() - now.getTime() : 0;
  const carry = !left ? 0 : planTier === next.tier ? left : planTrial ? 0 : left * ratio;
  return new Date(now.getTime() + Math.round(carry) + next.days * DAY_MS);
}
