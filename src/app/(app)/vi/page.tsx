import type { Metadata } from "next";
import { WalletsScreen } from "@/features/wallets/wallets-screen";

export const metadata: Metadata = { title: "Ví" };

export default function Page() {
  return <WalletsScreen />;
}
