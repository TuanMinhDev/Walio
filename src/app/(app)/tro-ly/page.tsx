import type { Metadata } from "next";
import { AssistantScreen } from "@/features/assistant/assistant-screen";

export const metadata: Metadata = { title: "Trợ lý AI" };

export default function Page() {
  return <AssistantScreen />;
}
