import type { Metadata } from "next";
import { StoreScreen } from "@/features/admin/store-map/screens";

export const metadata: Metadata = { title: "Kho ảnh" };

export default function Page() {
  return <StoreScreen kind="images" />;
}
