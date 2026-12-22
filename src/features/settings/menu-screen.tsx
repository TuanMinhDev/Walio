"use client";
import { ChevronRight, LogOut } from "lucide-react";
import Link from "next/link";
import { Page } from "@/components/page";
import { ADMIN, DAILY, SETTINGS } from "@/components/shell/nav-items";
import { useUser } from "@/components/user-provider";
import { Tile } from "@/components/ui/tag";
import { logout } from "../auth/use-auth";

/** Menu cho điện thoại: những màn không có trên thanh dưới. */
export function MenuScreen() {
  const user = useUser();
  const items = [...DAILY.filter((i) => ["/vi", "/bao-cao"].includes(i.href)), SETTINGS, ...(user.role === "admin" ? [ADMIN] : [])];
  const row = "flex w-full items-center gap-3.5 py-2.5 text-left font-medium";
  return (
    <Page title="Mục khác" subtitle={user.name}>
      <ul className="divide-y divide-line">
        {items.map(({ href, label, icon: Icon }) => (
          <li key={href}><Link href={href} className={row}><Tile><Icon aria-hidden /></Tile><span className="flex-1">{label}</span><ChevronRight aria-hidden className="size-5 text-mut" /></Link></li>
        ))}
        <li><button type="button" onClick={logout} className={row}><Tile tone="mut"><LogOut aria-hidden /></Tile>Đăng xuất</button></li>
      </ul>
    </Page>
  );
}
