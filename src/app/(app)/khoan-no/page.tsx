import type { Metadata } from "next";
import { DebtsScreen } from "@/features/debts/debts-screen";

export const metadata: Metadata = { title: "Khoản nợ" };

export default function Page() {
  return <DebtsScreen />;
}
