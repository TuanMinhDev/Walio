import { isMonthPlan, isYearPlan, TIER_PHOTOS, TIERS } from "@/lib/plans";
import type { PlanTier, PublicTier } from "@/lib/types";
import { db } from "@/server/db";
import { pricingShowsTiers } from "./settings";

type SellingPlan = { tier: PlanTier | null; days: number; price: number; credits: number };

/** Gom các gói đang bán theo hạng: giá tháng, giá năm, lượt AI. Hạng không còn gói nào đang bán thì bỏ. */
export function toPublicTiers(plans: SellingPlan[]): PublicTier[] {
  return TIERS.flatMap((tier) => {
    const mine = plans.filter((p) => p.tier === tier);
    const month = mine.find(isMonthPlan);
    const year = mine.find(isYearPlan);
    const main = month ?? year;
    if (!main) return [];
    return [{ tier, month: month?.price ?? null, year: year?.price ?? null, credits: main.credits, photos: TIER_PHOTOS[tier] }];
  });
}

/**
 * Giá trên trang Bảng giá: đọc thẳng các gói đang bán, admin sửa giá là trang đổi theo.
 * DB lỗi thì ẩn phần gói, trang vẫn mở được với cách Mua dài hạn.
 */
export async function publicPricing(): Promise<{ showTiers: boolean; tiers: PublicTier[] }> {
  try {
    const [showTiers, plans] = await Promise.all([
      pricingShowsTiers(),
      db.aiPlan.findMany({ where: { isActive: true, tier: { not: null } }, select: { tier: true, days: true, price: true, credits: true }, orderBy: [{ days: "asc" }, { id: "asc" }] }),
    ]);
    const tiers = toPublicTiers(plans);
    return { showTiers: showTiers && tiers.length > 0, tiers };
  } catch (error) {
    console.error("Bảng giá: chưa đọc được các gói", error);
    return { showTiers: false, tiers: [] };
  }
}
