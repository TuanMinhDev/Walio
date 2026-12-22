"use client";
import { Page } from "@/components/page";
import { AiKeysSection } from "./ai-keys-section";
import { CloudSection } from "./cloud-section";

export function ServicesScreen() {
  return (
    <Page title="Khóa AI và ảnh" subtitle="Gemini để nghe câu nói và đọc hóa đơn, Cloudinary để lưu ảnh hóa đơn">
      <div className="grid items-start gap-5 *:min-w-0 lg:gap-6 xl:grid-cols-[1.3fr_1fr]">
        <AiKeysSection />
        <CloudSection />
      </div>
    </Page>
  );
}
