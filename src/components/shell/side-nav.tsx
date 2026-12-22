"use client";
import { Plus, Wallet } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "../user-provider";
import { ADD_PATH, ADMIN_HOME, ADMIN_ITEMS, DAILY, isActive, SETTINGS, type NavItem } from "./nav-items";

function Group({ title, items }: { title: string; items: NavItem[] }) {
  const path = usePathname();
  return (
    <>
      <p className="mx-auto mt-3 mb-1 h-px w-8 bg-line xl:mx-0 xl:mt-4 xl:h-auto xl:w-auto xl:bg-transparent xl:px-3 xl:text-[12.5px] xl:font-medium xl:tracking-wide xl:text-mut xl:uppercase">
        <span className="hidden xl:inline">{title}</span>
      </p>
      {items.map(({ href, label, short, icon: Icon }) => {
        const active = isActive(path, href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} aria-label={label}
            className="relative isolate flex flex-col items-center gap-1 rounded-2xl px-0.5 py-2 text-center text-[11px] leading-tight whitespace-nowrap text-mut transition-colors hover:text-ink aria-[current]:font-semibold aria-[current]:text-nav-ink xl:h-11 xl:flex-row xl:gap-3 xl:px-3 xl:py-0 xl:text-left xl:text-[15px] xl:text-ink">
            {/* Viên nền trượt từ mục cũ sang mục mới. */}
            {active && <motion.span layoutId="side-nav-active" transition={{ type: "spring", stiffness: 420, damping: 36 }} className="absolute inset-0 -z-10 rounded-2xl bg-nav" />}
            <Icon aria-hidden className="size-[22px] shrink-0 xl:size-5" />
            <span aria-hidden className="xl:hidden">{short ?? label}</span>
            <span aria-hidden className="hidden xl:inline">{label}</span>
          </Link>
        );
      })}
    </>
  );
}

/**
 * Tablet: thanh hẹp chỉ có biểu tượng và nhãn ngắn. Máy tính rộng: thanh đủ chữ.
 * Admin không có sổ thu chi nên chỉ thấy các mục quản trị, không có nút Thêm giao dịch.
 */
export function SideNav() {
  const user = useUser();
  const admin = user.role === "admin";
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[88px] flex-col overflow-y-auto border-r border-line/60 bg-white/75 px-2.5 pt-5 pb-4 backdrop-blur-xl md:flex xl:w-64 xl:px-4 xl:pt-6">
      <Link href={admin ? ADMIN_HOME : "/tong-quan"} aria-label="Quản Lý Chi Tiêu, về trang đầu" className="flex items-center justify-center gap-2.5 xl:justify-start xl:px-2">
        <span className="accent-bg grid size-10 shrink-0 place-items-center rounded-[14px] text-white shadow-[0_8px_18px_-8px_var(--primary)]"><Wallet aria-hidden className="size-5" /></span>
        <span className="hidden text-[18px] leading-tight font-semibold text-deep xl:block">Quản Lý Chi Tiêu</span>
      </Link>
      {!admin && (
        <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} className="mt-5 mb-1 shrink-0">
          <Link href={ADD_PATH} aria-label="Thêm giao dịch" className="accent-bg mx-auto flex size-12 items-center justify-center gap-2 rounded-2xl font-semibold text-white shadow-[0_10px_22px_-10px_var(--primary)] xl:w-full">
            <Plus aria-hidden className="size-5" /><span className="hidden xl:inline">Thêm giao dịch</span>
          </Link>
        </motion.div>
      )}
      <nav aria-label="Các màn chính" className="grid">
        {admin ? <Group title="Quản trị" items={ADMIN_ITEMS} /> : (
          <>
            <Group title="Hằng ngày" items={DAILY} />
            <Group title="Hệ thống" items={[SETTINGS]} />
          </>
        )}
      </nav>
      <p className="mt-auto flex items-center justify-center gap-2.5 pt-4 text-[14px] text-mut xl:justify-start xl:px-2">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-tint font-semibold text-strong">{user.name.trim().charAt(0).toUpperCase()}</span>
        <span className="hidden truncate xl:block">{user.name}</span>
      </p>
    </aside>
  );
}
