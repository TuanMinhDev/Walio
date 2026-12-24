import type { Metadata } from "next";
import { AccountsScreen } from "@/features/admin/accounts-screen";

export const metadata: Metadata = { title: "Người dùng" };

export default function Page() {
  return <AccountsScreen />;
}
