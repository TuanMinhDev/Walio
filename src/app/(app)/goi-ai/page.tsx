import type { Metadata } from "next";
import { AiPlanScreen } from "@/features/ai-plans/ai-plan-screen";

export const metadata: Metadata = { title: "Gói" };

export default function Page() {
  return <AiPlanScreen />;
}
