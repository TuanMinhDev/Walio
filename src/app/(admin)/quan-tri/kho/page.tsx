import type { Metadata } from "next";
import { StoreMapScreen } from "@/features/admin/store-map/store-map-screen";

export const metadata: Metadata = { title: "Kho" };

export default function Page() {
  return <StoreMapScreen />;
}
