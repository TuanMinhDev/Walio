import type { Metadata } from "next";
import { PricingPage } from "@/features/pricing/pricing-page";
import { SUPPORT_ZALO_TEXT } from "@/lib/support";

export const metadata: Metadata = {
  title: "Bảng giá",
  description: `Sổ thu chi có AI: nói để ghi, chụp hóa đơn, Trợ lý hỏi đáp. Mua dài hạn 5.000.000đ hoặc gói Plus, Pro, Max từ 70.000đ/tháng. Liên hệ Zalo ${SUPPORT_ZALO_TEXT}.`,
};

export default function Page() {
  return <PricingPage />;
}
