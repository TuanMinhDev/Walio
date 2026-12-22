import type { Metadata } from "next";
import { AccountsScreen } from "@/features/admin/accounts-screen";

export const metadata: Metadata = { title: "Tài khoản" };

export default function Page() {
  return <AccountsScreen />;
}
