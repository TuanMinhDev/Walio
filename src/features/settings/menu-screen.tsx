"use client";
import { ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { Page } from "@/components/page";
import { ADMIN_ITEMS, DAILY, MORE_PATHS, SETTINGS } from "@/components/shell/nav-items";
import { Sticker } from "@/components/sticker";
import { useUser } from "@/components/user-provider";
import { logout } from "../auth/use-auth";

/** Hình dán và màu nền của từng dòng. */
const LOOK: Record<string, [string, string]> = {
  "/vi": ["ui-wallet", "#ffe8f0"],
  "/ngan-sach": ["ui-target", "#ffe9e9"],
  "/khoan-no": ["hand-coins", "#fff6d6"],
  "/bao-cao": ["ui-chart", "#e8ecff"],
  "/anh": ["ui-camera", "#e3f6f3"],
  "/cai-dat": ["ui-gear", "#eef1f5"],
  "/quan-tri": ["ui-palette", "#fff0e4"],
  "/quan-tri/tai-khoan": ["ui-cabinet", "#eef1f5"],
  "/quan-tri/cai-dat": ["ui-gear", "#eef1f5"],
  "/quan-tri/dich-vu": ["ui-key", "#fff6d6"],
};
const ROW = "group flex w-full items-center gap-3.5 rounded-2xl px-2.5 py-2.5 text-left text-[16px] font-medium transition-colors hover:bg-soft";

function Mark({ sticker, bg }: { sticker: string; bg: string }) {
  return <span className="grid size-11 shrink-0 place-items-center rounded-2xl" style={{ background: bg }}><Sticker name={sticker} size={26} /></span>;
}

/** Menu cho điện thoại: những màn không có trên thanh dưới. */
export function MenuScreen() {
  const user = useUser();
  const items = [...DAILY.filter((i) => MORE_PATHS.includes(i.href)), SETTINGS, ...(user.role === "admin" ? ADMIN_ITEMS : [])];
  return (
    <Page title="Mục khác" subtitle={user.name}>
      <ul className="card grid gap-0.5 p-2.5!">
        {items.map(({ href, label }, i) => (
          <motion.li key={href} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
            <Link href={href} className={ROW}>
              <Mark sticker={LOOK[href]?.[0] ?? "tag"} bg={LOOK[href]?.[1] ?? "#eef1f5"} />
              <span className="flex-1">{label}</span>
              <ChevronRight aria-hidden className="size-5 text-mut transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.li>
        ))}
        <li><button type="button" onClick={logout} className={ROW}><Mark sticker="ui-door" bg="#f4ebe1" />Đăng xuất</button></li>
      </ul>
    </Page>
  );
}
