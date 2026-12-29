import type { PlanTier, UserPlan } from "./types";

export const TIERS: PlanTier[] = ["plus", "pro", "max"];
export const TIER_NAMES: Record<PlanTier, string> = { plus: "Plus", pro: "Pro", max: "Max" };
/** Lượt AI mỗi tháng của từng gói, như trang Bảng giá. Dùng khi admin tặng gói mà chưa có gói tháng cùng hạng đang bán. */
export const TIER_AI: Record<PlanTier, number> = { plus: 100, pro: 250, max: 450 };
/** Số ảnh lưu được mỗi ngày (ảnh hóa đơn và ảnh kèm khoản chi), tính theo ngày ở múi giờ của người dùng. */
export const TIER_PHOTOS: Record<PlanTier, number> = { plus: 5, pro: 10, max: 20 };
/** Những gì mỗi gói có, hiện trên thẻ gói. */
export const TIER_PERKS: Record<PlanTier, string[]> = {
  plus: ["Ghi sổ đủ: ví, ngân sách, mục tiêu, khoản nợ, báo cáo", `Lưu ${TIER_PHOTOS.plus} ảnh mỗi ngày vào Lưu trữ`, "Nói để ghi thu chi"],
  pro: ["Mọi thứ của Plus", `Lưu ${TIER_PHOTOS.pro} ảnh mỗi ngày`, "Chụp hóa đơn, chia tiền với bạn bè", "Nói để điều khiển: tạo ví, chuyển tiền, góp mục tiêu", "Trợ lý hỏi đáp về tiền của bạn"],
  max: ["Mọi thứ của Pro", `Lưu ${TIER_PHOTOS.max} ảnh mỗi ngày`, "Nhiều lượt AI nhất, cho người dùng AI mỗi ngày"],
};

/** Gói còn từ chừng này ngày trở xuống thì nhắc gia hạn. */
export const RENEW_DAYS = 3;
const DAY_MS = 86_400_000;

export const EXPIRED_MESSAGE = "Gói của bạn đã hết hạn nên chưa ghi thêm được. Sổ cũ vẫn xem và xuất được, gia hạn ở mục Gói để ghi tiếp.";
/** Người mới đăng ký chưa có gói (không có dùng thử): mua gói rồi mới ghi được. */
export const NO_PLAN_MESSAGE = "Bạn chưa có gói nên chưa ghi được. Chọn gói ở mục Gói để bắt đầu ghi sổ.";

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

/** "Pro", "Dùng thử Pro" (tài khoản cũ còn dùng thử, app không cho dùng thử nữa). */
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

/** Thứ bậc hạng gói: Plus thấp nhất, Max cao nhất. */
/** Gói tháng (28 tới 31 ngày) và gói năm (360 tới 366 ngày). */
export const isMonthPlan = (p: { days: number }) => p.days >= 28 && p.days <= 31;
export const isYearPlan = (p: { days: number }) => p.days >= 360 && p.days <= 366;

const TIER_RANK: Record<PlanTier, number> = { plus: 1, pro: 2, max: 3 };
export const isHigherTier = (tier: PlanTier, than: PlanTier) => TIER_RANK[tier] > TIER_RANK[than];

/**
 * Tiền nâng cấp giữa chừng: chênh lệch giá mỗi ngày (theo gói tháng của hai hạng) nhân số ngày còn lại,
 * làm tròn lên nghìn đồng, ít nhất 1.000đ vì mã QR cần số tiền. Gói mới không đắt hơn thì không phải nâng cấp: null.
 */
export function upgradePrice(from: { price: number; days: number }, to: { price: number; days: number }, daysLeft: number) {
  const perDay = to.price / to.days - from.price / from.days;
  if (perDay <= 0 || daysLeft <= 0) return null;
  return Math.max(1000, Math.ceil((perDay * daysLeft) / 1000 - 1e-9) * 1000);
}
