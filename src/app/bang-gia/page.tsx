import type { Metadata } from "next";
import { cache } from "react";
import { PricingPage } from "@/features/pricing/pricing-page";
import { todayIn } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { TIER_NAMES } from "@/lib/plans";
import { SUPPORT_ZALO_TEXT } from "@/lib/support";
import { publicPricing } from "@/server/modules/ai-plans/pricing";

// Đọc một lần cho cả tiêu đề trang và nội dung.
const pricing = cache(publicPricing);

export async function generateMetadata(): Promise<Metadata> {
  const { showTiers, tiers } = await pricing();
  const months = tiers.flatMap((t) => (t.month === null ? [] : [t.month]));
  const plans = showTiers && months.length ? ` hoặc gói ${tiers.map((t) => TIER_NAMES[t.tier]).join(", ")} từ ${formatMoney(Math.min(...months))}/tháng` : "";
  return {
    title: "Bảng giá",
    description: `Sổ thu chi có AI: nói để ghi, chụp hóa đơn, Trợ lý hỏi đáp. Mua dài hạn 5.000.000đ${plans}. Liên hệ Zalo ${SUPPORT_ZALO_TEXT}.`,
  };
}

export default async function Page() {
  const [year, month] = todayIn("Asia/Ho_Chi_Minh").split("-");
  return <PricingPage pricing={await pricing()} month={`${Number(month)}/${year}`} />;
}
