import type { Metadata } from "next";
import { AiPlansScreen } from "@/features/admin/ai-plans-screen";

export const metadata: Metadata = { title: "Gói" };

export default function Page() {
  return <AiPlansScreen />;
}
