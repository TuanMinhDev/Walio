"use client";
import { ChevronRight, LogOut } from "lucide-react";
import Link from "next/link";
import { Page } from "@/components/page";
import { ADMIN_ITEMS, DAILY, SETTINGS } from "@/components/shell/nav-items";
import { useUser } from "@/components/user-provider";
import { Tile } from "@/components/ui/tag";
import { CATEGORY_COLORS } from "@/lib/category-colors";
import { logout } from "../auth/use-auth";

/** Mỗi dòng một màu nhấn cho dễ nhận ra, lặp lại khi hết màu. */
const TONES = [CATEGORY_COLORS["hand-coins"], CATEGORY_COLORS.laptop, CATEGORY_COLORS.tag, CATEGORY_COLORS.clapperboard, CATEGORY_COLORS.house, CATEGORY_COLORS.utensils];

/** Menu cho điện thoại: những màn không có trên thanh dưới. */
export function MenuScreen() {
  const user = useUser();
  const items = [...DAILY.filter((i) => ["/vi", "/bao-cao"].includes(i.href)), SETTINGS, ...(user.role === "admin" ? ADMIN_ITEMS : [])];
  const row = "group -mx-2.5 flex w-[calc(100%+20px)] items-center gap-3.5 rounded-2xl px-2.5 py-2.5 text-left font-medium transition-colors hover:bg-soft";
  return (
    <Page title="Mục khác" subtitle={user.name}>
      <ul className="card grid gap-0.5 py-2.5!">
        {items.map(({ href, label, icon: Icon }, i) => (
          <li key={href}>
            <Link href={href} className={row}>
              <span className="grid size-[42px] shrink-0 place-items-center rounded-[14px] [&_svg]:size-5" style={{ background: TONES[i % TONES.length].bg, color: TONES[i % TONES.length].fg }}><Icon aria-hidden /></span>
              <span className="flex-1">{label}</span>
              <ChevronRight aria-hidden className="size-5 text-mut transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
        <li><button type="button" onClick={logout} className={row}><Tile tone="mut"><LogOut aria-hidden /></Tile>Đăng xuất</button></li>
      </ul>
    </Page>
  );
}
