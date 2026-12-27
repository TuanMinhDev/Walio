import type { Metadata } from "next";
import { AiPlanScreen } from "@/features/ai-plans/ai-plan-screen";

export const metadata: Metadata = { title: "Gói AI" };

export default function Page() {
  return <AiPlanScreen />;
}
