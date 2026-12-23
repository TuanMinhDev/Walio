import type { Metadata } from "next";
import { DiagramScreen } from "@/features/admin/store-map/screens";

export const metadata: Metadata = { title: "Sơ đồ" };

export default function Page() {
  return <DiagramScreen />;
}
