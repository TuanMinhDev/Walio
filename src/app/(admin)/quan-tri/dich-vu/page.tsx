import type { Metadata } from "next";
import { ServicesScreen } from "@/features/admin/services-screen";

export const metadata: Metadata = { title: "Khóa AI và ảnh" };

export default function Page() {
  return <ServicesScreen />;
}
