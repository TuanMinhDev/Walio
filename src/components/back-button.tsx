"use client";
import { ArrowLeft } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { ADMIN_HOME, ADMIN_ITEMS, DAILY, MORE_PATHS, SETTINGS, TABS } from "./shell/nav-items";

/** Màn có sẵn trên thanh dưới của điện thoại: không cần nút lùi. */
const ON_TABS = new Set([...TABS, ...ADMIN_ITEMS].map((i) => i.href));
/** Màn có trên menu bên của máy tính: nút lùi chỉ hiện ở điện thoại. */
const ON_SIDE = new Set([...DAILY, SETTINGS, ...ADMIN_ITEMS].map((i) => i.href));

/** Nơi quay về khi không có trang trước trong lịch sử (mở thẳng bằng link trong thẻ mới). */
export function parentOf(path: string) {
  if (MORE_PATHS.includes(path) || path === SETTINGS.href) return "/muc-khac";
  if (path.startsWith("/giao-dich/")) return "/giao-dich";
  if (path.startsWith("/muc-tieu/")) return "/muc-tieu";
  if (path.startsWith("/quan-tri/tai-khoan/")) return "/quan-tri/tai-khoan";
  if (path.startsWith("/quan-tri/")) return ADMIN_HOME;
  return "/tong-quan";
}

/**
 * Nút lùi cho những màn không nằm trên thanh dưới: lùi về trang trước, không có thì về màn cha.
 * Tự ẩn ở màn đã có trên menu.
 */
export function BackButton({ className }: { className?: string }) {
  const path = usePathname();
  const router = useRouter();
  if (ON_TABS.has(path)) return null;
  const back = () => {
    // Trang mở trong thẻ mới chưa có trang trước để lùi về.
    if (history.length > 1) router.back();
    else router.replace(parentOf(path));
  };
  return (
    <button type="button" aria-label="Quay lại" onClick={back}
      className={cn("grid size-11 shrink-0 place-items-center rounded-full bg-white text-strong shadow-[0_4px_14px_-8px_#0f172a40] ring-1 ring-line/70 transition-transform hover:bg-tint active:scale-90", ON_SIDE.has(path) && "md:hidden", className)}>
      <ArrowLeft aria-hidden className="size-[21px]" />
    </button>
  );
}
