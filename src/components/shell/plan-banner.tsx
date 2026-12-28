"use client";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AI_PLAN_PATH, dayOf } from "@/lib/ai-plans";
import { daysLeft, planName, RENEW_DAYS } from "@/lib/plans";
import { useUser } from "../user-provider";

/**
 * Thanh nhắc gói trên cùng: gói đã hết hạn (sổ chỉ xem và xuất được), hoặc còn ít ngày. Ở màn Gói thì không hiện.
 */
export function PlanBanner() {
  const { plan, role } = useUser();
  const path = usePathname();
  if (role === "admin" || path === AI_PLAN_PATH) return null;
  const left = plan.active && plan.until ? daysLeft(plan.until) : 0;
  if (plan.active && left > RENEW_DAYS) return null;
  const text = !plan.active
    ? plan.until ? `${planName(plan)} đã hết hạn ngày ${dayOf(plan.until)}. Sổ chỉ xem và xuất được.` : "Bạn chưa có gói. Sổ chỉ xem và xuất được."
    : `${planName(plan)} còn ${left} ngày, tới ${dayOf(plan.until!)}.`;
  return (
    <div role="status" className={`flex items-center gap-3 px-4 py-2.5 text-[14px] ${plan.active ? "bg-warn-bg text-warn" : "bg-danger-bg text-danger"}`}>
      <Sparkles aria-hidden className="size-5 shrink-0" />
      <p className="min-w-0 flex-1 leading-snug">{text}</p>
      <Link href={AI_PLAN_PATH} className="shrink-0 rounded-lg bg-white/70 px-3 py-1.5 font-semibold whitespace-nowrap hover:bg-white">
        {plan.active ? "Gia hạn" : "Xem gói"}
      </Link>
    </div>
  );
}
