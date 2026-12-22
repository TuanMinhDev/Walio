"use client";
import { Plus, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "../user-provider";
import { ADD_PATH, ADMIN, DAILY, isActive, SETTINGS, type NavItem } from "./nav-items";

function Group({ title, items }: { title: string; items: NavItem[] }) {
  const path = usePathname();
  return (
    <>
      <p className="px-3 pt-3.5 pb-1 text-[13px] text-mut">{title}</p>
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={isActive(path, href) ? "page" : undefined}
          className="flex h-[42px] items-center gap-3 rounded-[10px] px-3 text-[15px] hover:bg-soft aria-[current]:bg-nav aria-[current]:font-semibold aria-[current]:text-nav-ink">
          <Icon aria-hidden className="size-5" />{label}
        </Link>
      ))}
    </>
  );
}

export function SideNav() {
  const user = useUser();
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col overflow-y-auto border-r border-line bg-white px-4 pt-6 pb-4 lg:flex">
      <p className="flex items-center gap-2.5 px-2.5 text-[19px] font-semibold text-deep"><Wallet aria-hidden className="size-5" />Sổ Thu Chi</p>
      <Link href={ADD_PATH} className="mt-5 mb-2 flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-white hover:bg-strong">
        <Plus aria-hidden className="size-5" />Thêm giao dịch
      </Link>
      <nav aria-label="Các màn chính" className="grid">
        <Group title="Hằng ngày" items={DAILY} />
        <Group title="Hệ thống" items={user.role === "admin" ? [SETTINGS, ADMIN] : [SETTINGS]} />
      </nav>
      <p className="mt-auto truncate px-3 pt-4 text-[13px] text-mut">{user.name}</p>
    </aside>
  );
}
