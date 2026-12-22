"use client";
import { Check } from "lucide-react";
import { Page } from "@/components/page";
import { useTheme } from "@/components/theme/theme-provider";
import { Tag } from "@/components/ui/tag";
import { formatDate } from "@/lib/dates";
import { THEMES } from "@/lib/themes";
import type { ThemeSetting } from "@/lib/types";
import { ThemeThumbnail } from "./theme-thumbnail";

export function ThemeScreen({ setting }: { setting: ThemeSetting }) {
  const { saved, preview, setPreview } = useTheme();
  const history = setting.updatedAt ? ` Đổi lần cuối ngày ${formatDate(setting.updatedAt.slice(0, 10))}${setting.updatedBy ? ` bởi ${setting.updatedBy}` : ""}.` : "";
  return (
    <Page title="Màu giao diện" subtitle="Áp dụng cho mọi người dùng, trên cả điện thoại và máy tính">
      <section>
        <h2>Chọn một bảng màu</h2>
        <p className="mt-1 text-[14.5px] text-mut">Bấm để xem thử trên máy của bạn trước khi áp dụng.{history}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 2xl:grid-cols-4">
          {THEMES.map(({ key, name }) => (
            <button key={key} type="button" aria-pressed={key === (preview ?? saved)} onClick={() => setPreview(key === saved ? null : key)}
              className="grid content-start gap-3 rounded-[20px] p-2.5 pb-3.5 text-left inset-ring-[1.5px] inset-ring-line transition-[background-color,box-shadow,translate] hover:-translate-y-0.5 hover:bg-soft hover:shadow-[0_12px_26px_-16px_#0f172a59] aria-pressed:inset-ring-[3px] aria-pressed:inset-ring-primary">
              <ThemeThumbnail theme={key} />
              <span className="flex min-h-[30px] flex-wrap items-center justify-between gap-2 px-1">
                <b>{name}</b>
                {key === saved ? <Tag tone="tint"><Check aria-hidden />Đang dùng</Tag> : key === preview && <Tag tone="warn">Xem thử</Tag>}
              </span>
            </button>
          ))}
        </div>
      </section>
    </Page>
  );
}
