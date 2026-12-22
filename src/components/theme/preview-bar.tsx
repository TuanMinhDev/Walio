"use client";
import { api } from "@/lib/api";
import { themeName, type ThemeKey } from "@/lib/themes";
import { useAction } from "@/lib/use-action";
import { useTheme } from "./theme-provider";

/** Thanh nổi khi admin đang xem thử màu. Chưa bấm áp dụng thì người khác không thấy gì. */
export function PreviewBar() {
  const { preview, setPreview } = useTheme();
  const apply = useAction((theme: ThemeKey) => api.put("/settings/theme", { theme }), { done: "Đã đổi màu cho mọi người" });
  if (!preview) return null;
  const button = "min-h-12 flex-1 rounded-xl px-4 font-semibold whitespace-nowrap";
  return (
    <div className="fixed inset-x-3 bottom-[104px] z-30 mx-auto grid gap-2.5 rounded-[18px] bg-ink p-3.5 text-white shadow-xl lg:bottom-6 lg:left-[calc(256px+12px)] lg:flex lg:w-max lg:items-center lg:gap-5 lg:py-3 lg:pr-3 lg:pl-5">
      <div>
        <b className="block">Đang xem thử màu {themeName(preview).toLowerCase()}</b>
        <small className="block text-[13.5px] text-white/80">Chỉ mình bạn thấy. Bạn có thể mở màn khác để xem.</small>
      </div>
      <div className="flex gap-2.5">
        <button type="button" disabled={apply.pending} onClick={() => apply.run(preview)} className={`${button} bg-white text-ink disabled:opacity-60`}>Áp dụng cho mọi người</button>
        <button type="button" onClick={() => setPreview(null)} className={`${button} inset-ring-[1.5px] inset-ring-white/50`}>Bỏ</button>
      </div>
    </div>
  );
}
