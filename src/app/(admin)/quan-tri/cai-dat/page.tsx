import type { Metadata } from "next";
import { AdminSettingsScreen } from "@/features/admin/admin-settings";

export const metadata: Metadata = { title: "Cài đặt" };

export default function Page() {
  return <AdminSettingsScreen />;
}
