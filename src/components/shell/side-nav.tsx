"use client";
import { Plus, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "../user-provider";
import { ADD_PATH, ADMIN_ITEMS, DAILY, isActive, SETTINGS, type NavItem } from "./nav-items";

function Group({ title, items }: { title: string; items: NavItem[] }) {
  const path = usePathname();
  return (
    <>
      <p className="px-3 pt-4 pb-1 text-[12.5px] font-medium tracking-wide text-mut uppercase">{title}</p>
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={isActive(path, href) ? "page" : undefined}
          className="group relative flex h-[42px] items-center gap-3 rounded-xl px-3 text-[15px] transition-colors hover:bg-soft aria-[current]:bg-nav aria-[current]:font-semibold aria-[current]:text-nav-ink">
          <i aria-hidden className="absolute top-2.5 bottom-2.5 -left-4 w-1 scale-y-0 rounded-r-full bg-primary transition-transform group-aria-[current]:scale-y-100" />
          <Icon aria-hidden className="size-5 transition-transform group-hover:scale-110" />{label}
        </Link>
      ))}
    </>
  );
}

export function SideNav() {
  const user = useUser();
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col overflow-y-auto border-r border-line/80 bg-white/90 px-4 pt-6 pb-4 backdrop-blur-xl lg:flex">
      <p className="flex items-center gap-2.5 px-2 text-[19px] font-semibold text-deep">
        <span className="accent-bg grid size-9 place-items-center rounded-xl text-white shadow-[0_6px_14px_-6px_var(--primary)]"><Wallet aria-hidden className="size-5" /></span>
        Quản Lý Chi Tiêu
      </p>
      <Link href={ADD_PATH} className="accent-bg mt-5 mb-2 flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl font-semibold text-white shadow-[0_10px_20px_-10px_var(--primary)] transition-[filter,box-shadow] hover:brightness-110 hover:shadow-[0_12px_24px_-10px_var(--primary)]">
        <Plus aria-hidden className="size-5" />Thêm giao dịch
      </Link>
      <nav aria-label="Các màn chính" className="grid">
        <Group title="Hằng ngày" items={DAILY} />
        <Group title="Hệ thống" items={user.role === "admin" ? [SETTINGS, ...ADMIN_ITEMS] : [SETTINGS]} />
      </nav>
      <p className="mt-auto flex items-center gap-2.5 rounded-xl px-2 pt-4 text-[14px] text-mut">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--tint),color-mix(in_srgb,var(--glow)_45%,white))] font-semibold text-strong">{user.name.trim().charAt(0).toUpperCase()}</span>
        <span className="truncate">{user.name}</span>
      </p>
    </aside>
  );
}
