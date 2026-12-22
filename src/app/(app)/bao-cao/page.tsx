import type { Metadata } from "next";
import { ReportScreen } from "@/features/reports/report-screen";

export const metadata: Metadata = { title: "Báo cáo" };

export default function Page() {
  return <ReportScreen />;
}
