"use client";
import { Plus } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "../user-provider";
import { ADD_PATH, ADMIN_ITEMS, isActive, MORE_PATHS, TABS } from "./nav-items";

const ITEM = "relative grid content-center justify-items-center gap-0.5 text-[11.5px] whitespace-nowrap text-mut aria-[current]:font-semibold aria-[current]:text-nav-ink";

/**
 * Thanh dưới của điện thoại: một viên nổi bo tròn, viên nền trượt theo tab đang mở.
 * Admin không có sổ thu chi: thanh chỉ gồm các mục quản trị, không có nút Thêm.
 */
export function TabBar() {
  const path = usePathname();
  const admin = useUser().role === "admin";
  // Các màn mở từ Mục khác thì tab Mục khác sáng.
  const current = (href: string) => isActive(path, href) || (href === "/muc-khac" && MORE_PATHS.some((p) => isActive(path, p)));
  const tabs = (admin ? ADMIN_ITEMS : TABS).map(({ href, label, short, icon: Icon }) => {
    const active = path !== ADD_PATH && current(href);
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} className={ITEM}>
        {/* Admin có nhiều mục hơn nên viên nền hẹp hơn, cho vừa một hàng trên điện thoại nhỏ. */}
        <span className={`relative grid h-8 place-items-center ${admin ? "w-10" : "w-14"}`}>
          {active && <motion.span layoutId="tab-bar-active" transition={{ type: "spring", stiffness: 460, damping: 34 }} className="absolute inset-0 rounded-full bg-nav" />}
          <Icon aria-hidden className="relative size-[22px]" />
        </span>
        {admin ? (short ?? label) : label}
      </Link>
    );
  });
  const add = (
    <Link key="add" href={ADD_PATH} aria-label="Thêm giao dịch" aria-current={path === ADD_PATH ? "page" : undefined} className="grid place-items-center">
      <motion.span whileTap={{ scale: 0.88 }} className="accent-bg -mt-7 grid size-[58px] place-items-center rounded-full text-white shadow-[0_12px_24px_-8px_var(--primary)] ring-[5px] ring-canvas">
        <Plus aria-hidden className="size-7" />
      </motion.span>
    </Link>
  );
  return (
    <nav aria-label="Các màn chính" data-tour="nav" className="fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-20 mx-auto grid h-[66px] max-w-[460px] rounded-[26px] bg-white/90 px-1 shadow-[0_14px_36px_-14px_#0f172a59] ring-1 ring-line/60 backdrop-blur-xl md:hidden"
      style={{ gridTemplateColumns: `repeat(${admin ? tabs.length : 5}, minmax(0, 1fr))` }}>
      {admin ? tabs : [...tabs.slice(0, 2), add, ...tabs.slice(2)]}
    </nav>
  );
}
