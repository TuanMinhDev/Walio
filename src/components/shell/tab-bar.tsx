"use client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADD_PATH, isActive, TABS } from "./nav-items";

const ITEM = "grid content-center justify-items-center gap-[3px] text-[13px] whitespace-nowrap text-mut";

export function TabBar() {
  const path = usePathname();
  const tabs = TABS.map(({ href, label, icon: Icon }) => (
    <Link key={href} href={href} aria-current={isActive(path, href) && path !== ADD_PATH ? "page" : undefined} className={`${ITEM} aria-[current]:font-semibold aria-[current]:text-primary`}>
      <Icon aria-hidden className="size-[23px]" />{label}
    </Link>
  ));
  const add = (
    <Link key="add" href={ADD_PATH} className={ITEM}>
      <span className="-mt-[22px] grid size-[46px] place-items-center rounded-full bg-primary text-white ring-[5px] ring-white"><Plus aria-hidden className="size-6" /></span>Thêm
    </Link>
  );
  return (
    <nav aria-label="Các màn chính" className="fixed inset-x-0 bottom-0 z-20 grid h-[calc(74px+env(safe-area-inset-bottom))] grid-cols-5 border-t border-line bg-white px-1 pb-[calc(6px+env(safe-area-inset-bottom))] lg:hidden">
      {[...tabs.slice(0, 2), add, ...tabs.slice(2)]}
    </nav>
  );
}
