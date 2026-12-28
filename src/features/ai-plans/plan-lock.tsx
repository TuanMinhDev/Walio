"use client";
import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { Mascot } from "@/components/mascot";
import { ButtonLink } from "@/components/ui/button";
import { useUser } from "@/components/user-provider";
import { AI_PLAN_PATH } from "@/lib/ai-plans";
import { FEATURE_NAMES, type ProFeature } from "@/lib/plans";

/**
 * Thẻ thay cho một việc gói đang dùng chưa có: gói đã hết hạn (sổ chỉ xem và xuất được), hoặc việc chỉ gói Pro và Max có.
 * children: cách khác để làm tiếp mà không cần nâng gói, ví dụ tự nhập số tiền và vẫn giữ ảnh hóa đơn.
 */
export function PlanLock({ feature, onClose, children }: { feature?: ProFeature; onClose?: () => void; children?: ReactNode }) {
  const { plan } = useUser();
  const expired = !plan.active;
  const title = expired ? "Gói của bạn đã hết hạn" : `${FEATURE_NAMES[feature ?? "assistant"]} có trong gói Pro`;
  const text = expired
    ? "Sổ cũ vẫn xem và xuất được. Mua hoặc gia hạn gói để ghi tiếp."
    : "Gói Plus có ghi sổ đủ, lưu ảnh và nói để ghi thu chi. Lên Pro hoặc Max để có thêm việc này.";
  return (
    <div className="grid justify-items-center gap-3 py-3 text-center">
      <Mascot size={88} sad={expired} className="animate-pop" />
      <h3 className="max-w-[22em] text-[19px] font-semibold">{title}</h3>
      <p className="max-w-[30em] text-mut">{text}</p>
      <div className="mt-1 grid w-full max-w-[360px] gap-2.5">
        <ButtonLink href={AI_PLAN_PATH} onClick={onClose}><Sparkles aria-hidden />Xem các gói</ButtonLink>
        {!expired && children}
      </div>
    </div>
  );
}
