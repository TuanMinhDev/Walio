import type { Metadata } from "next";
import { ThemeScreen } from "@/features/admin/theme-screen";
import { getThemeSetting } from "@/server/modules/settings/service";

export const metadata: Metadata = { title: "Màu giao diện" };

export default async function Page() {
  return <ThemeScreen setting={await getThemeSetting()} />;
}
