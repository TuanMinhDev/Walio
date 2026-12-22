import type { Metadata } from "next";
import { StoresScreen } from "@/features/admin/stores-screen";

export const metadata: Metadata = { title: "Kho dữ liệu" };

export default function Page() {
  return <StoresScreen />;
}
