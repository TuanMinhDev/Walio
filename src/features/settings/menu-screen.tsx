"use client";
import { ChevronRight, LogOut, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { Page } from "@/components/page";
import { ADMIN_ITEMS, DAILY, MORE_PATHS, SETTINGS } from "@/components/shell/nav-items";
import { useUser } from "@/components/user-provider";
import { logout } from "../auth/use-auth";

const ROW = "group flex w-full items-center gap-3.5 rounded-2xl px-2.5 py-2.5 text-left text-[16px] font-medium transition-colors hover:bg-soft";

/** Icon nét mảnh trong ô nền nhạt, cùng một tông với cả ứng dụng. */
function Mark({ icon: Icon }: { icon: LucideIcon }) {
  return <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-tint text-primary"><Icon aria-hidden className="size-[21px]" strokeWidth={1.9} /></span>;
}

/** Menu cho điện thoại: những màn không có trên thanh dưới. */
export function MenuScreen() {
  const user = useUser();
  const items = [...DAILY.filter((i) => MORE_PATHS.includes(i.href)), SETTINGS, ...(user.role === "admin" ? ADMIN_ITEMS : [])];
  return (
    <Page title="Mục khác" subtitle={user.name}>
      <ul className="card grid gap-0.5 p-2.5!">
        {items.map(({ href, label, icon }, i) => (
          <motion.li key={href} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
            <Link href={href} className={ROW}>
              <Mark icon={icon} />
              <span className="flex-1">{label}</span>
              <ChevronRight aria-hidden className="size-5 text-mut transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.li>
        ))}
        <li><button type="button" onClick={logout} className={ROW}><Mark icon={LogOut} />Đăng xuất</button></li>
      </ul>
    </Page>
  );
}
