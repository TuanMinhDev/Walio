"use client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADD_PATH, isActive, TABS } from "./nav-items";

const ITEM = "group grid content-center justify-items-center gap-[3px] text-[12.5px] whitespace-nowrap text-mut";

export function TabBar() {
  const path = usePathname();
  const tabs = TABS.map(({ href, label, icon: Icon }) => (
    <Link key={href} href={href} aria-current={isActive(path, href) && path !== ADD_PATH ? "page" : undefined} className={`${ITEM} aria-[current]:font-semibold aria-[current]:text-nav-ink`}>
      {/* Tab đang mở có viên nền màu phía sau biểu tượng. */}
      <span className="grid h-8 w-14 place-items-center rounded-full transition-colors group-aria-[current]:bg-nav"><Icon aria-hidden className="size-[22px]" /></span>{label}
    </Link>
  ));
  const add = (
    <Link key="add" href={ADD_PATH} aria-current={path === ADD_PATH ? "page" : undefined} className={`${ITEM} aria-[current]:font-semibold aria-[current]:text-nav-ink`}>
      <span className="accent-bg -mt-[26px] grid size-[52px] place-items-center rounded-[18px] text-white shadow-[0_10px_22px_-8px_var(--primary)] ring-[5px] ring-white transition-transform active:scale-95">
        <Plus aria-hidden className="size-[26px]" />
      </span>
      Thêm
    </Link>
  );
  return (
    <nav aria-label="Các màn chính" className="fixed inset-x-0 bottom-0 z-20 grid h-[calc(74px+env(safe-area-inset-bottom))] grid-cols-5 border-t border-line/70 bg-white/90 px-1 pb-[calc(6px+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-16px_#0f172a40] backdrop-blur-xl lg:hidden">
      {[...tabs.slice(0, 2), add, ...tabs.slice(2)]}
    </nav>
  );
}
