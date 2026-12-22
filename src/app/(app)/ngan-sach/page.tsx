import type { Metadata } from "next";
import { BudgetScreen } from "@/features/budgets/budget-screen";

export const metadata: Metadata = { title: "Ngân sách" };

export default function Page() {
  return <BudgetScreen />;
}
