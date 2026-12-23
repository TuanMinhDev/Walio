import type { Metadata } from "next";
import { PhotosScreen } from "@/features/photos/photos-screen";

export const metadata: Metadata = { title: "Lưu trữ" };

export default function Page() {
  return <PhotosScreen />;
}
