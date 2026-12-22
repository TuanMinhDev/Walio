import type { Metadata } from "next";
import { MenuScreen } from "@/features/settings/menu-screen";

export const metadata: Metadata = { title: "Mục khác" };

export default function Page() {
  return <MenuScreen />;
}
