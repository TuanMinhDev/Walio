import type { Metadata } from "next";
import { AiPlansScreen } from "@/features/admin/ai-plans-screen";

export const metadata: Metadata = { title: "Gói AI" };

export default function Page() {
  return <AiPlansScreen />;
}
