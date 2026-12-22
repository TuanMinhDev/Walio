"use client";
import { ArrowDownLeft, ArrowUpRight, Gauge, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { FitMoney } from "@/components/fit-money";
import { Sticker } from "@/components/sticker";
import { TextLink } from "@/components/ui/button";
import { useToday, useUser } from "@/components/user-provider";
import { WalletCard } from "@/components/wallet-card";
import { formatDayTitle } from "@/lib/dates";
import { formatCompact, formatMoney } from "@/lib/money";
import type { Overview } from "@/lib/types";
import { QuickCapture } from "../smart-entry/quick-capture";

/** amount rỗng là đang tải. Màn dưới 400 px hiện số gọn ("16,8 tr") cho khỏi bị cắt. */
function Figure({ icon: Icon, label, amount, tone }: { icon: LucideIcon; label: string; amount?: number; tone: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-glass px-2 py-2.5 ring-1 ring-white/15 backdrop-blur-md sm:px-3">
      <span className={`hidden size-8 shrink-0 place-items-center rounded-full sm:grid ${tone}`}><Icon aria-hidden className="size-[17px]" /></span>
      <span className="min-w-0">
        <dt className="truncate text-[12px] text-hero-mut sm:text-[13px]">{label}</dt>
        <dd className="tabular truncate text-[13.5px] font-semibold sm:text-[16px]">
          {amount === undefined ? "…" : <><span className="min-[400px]:hidden">{formatCompact(amount)}</span><span className="hidden min-[400px]:inline">{formatMoney(amount)}</span></>}
        </dd>
      </span>
    </div>
  );
}

/** Thẻ số dư: lời chào, tổng tiền các ví, thu chi và ngân sách còn lại của tháng. */
function BalanceCard({ data }: { data?: Overview }) {
  const user = useUser();
  const today = useToday();
  const month = Number(today.slice(5, 7));
  const left = data && data.budget.limit - data.budget.spent;
  return (
    <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}
      className="hero-bg relative isolate flex h-full flex-col overflow-hidden rounded-[30px] p-5 text-hero-ink shadow-[0_24px_44px_-26px_var(--hero)] md:p-7">
      <span aria-hidden className="animate-float pointer-events-none absolute -top-20 right-[6%] -z-10 size-64 rounded-full bg-glow/35 blur-3xl" />
      <motion.span aria-hidden animate={{ y: [0, -8, 0], rotate: [-8, -3, -8] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} className="pointer-events-none absolute top-4 right-4 md:top-6 md:right-7">
        <Sticker name="ui-wings" size={72} className="size-14 drop-shadow-[0_10px_14px_#0000002e] md:size-[72px]" />
      </motion.span>
      <p className="max-w-[calc(100%-72px)] text-[15px] text-hero-mut">
        Chào <b className="text-hero-ink">{user.name}</b>, {formatDayTitle(today, "").replace(",", "").toLowerCase()}
      </p>
      <h1 className="mt-5 text-[15px] font-normal tracking-normal text-hero-mut md:mt-7 md:text-base">Tổng số dư các ví</h1>
      <FitMoney amount={data?.totalBalance} max={52} countUp className="leading-[1.1] font-semibold tracking-tight" />
      <dl className="mt-auto grid grid-cols-3 gap-2 pt-5">
        <Figure icon={ArrowDownLeft} label={`Thu tháng ${month}`} amount={data?.income} tone="bg-good-bg text-good" />
        <Figure icon={ArrowUpRight} label={`Chi tháng ${month}`} amount={data?.expense} tone="bg-[#fff0e4] text-expense" />
        {(!data || data.budget.limit > 0) && (
          <Figure icon={Gauge} label={left !== undefined && left < 0 ? "Vượt ngân sách" : "Ngân sách còn"} tone={left !== undefined && left < 0 ? "bg-danger-bg text-danger" : "bg-tint text-strong"}
            amount={left === undefined ? left : Math.abs(left)} />
        )}
      </dl>
    </motion.div>
  );
}

/** Dải ví: vuốt ngang trên điện thoại, xếp lưới trên màn rộng. */
function WalletStrip({ wallets }: { wallets: Overview["wallets"] }) {
  if (!wallets.length) return null;
  return (
    <div className="min-w-0">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2>Ví của bạn</h2>
        <TextLink href="/vi">Xem các ví</TextLink>
      </div>
      <ul className="no-scrollbar -mx-4 mt-2 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
        {wallets.map((wallet, i) => (
          <motion.li key={wallet.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.06, type: "spring", stiffness: 280, damping: 28 }} whileHover={{ y: -4 }}
            className="w-[172px] shrink-0 snap-start md:w-auto">
            <Link href="/vi" aria-label={`Ví ${wallet.name}, ${formatMoney(wallet.balance)}`} className="block rounded-[22px]"><WalletCard wallet={wallet} index={i} chip /></Link>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/** Đầu Tổng quan: các cách ghi nhanh, thẻ số dư, rồi dải ví. Trên điện thoại ghi nhanh đứng trước tiên. */
export function Hero({ data }: { data?: Overview }) {
  return (
    <header className="page-x grid grid-cols-[minmax(0,1fr)] gap-5 pt-4 md:pt-8">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <BalanceCard data={data} />
        <div className="order-first lg:order-none"><QuickCapture /></div>
      </div>
      {data && <WalletStrip wallets={data.wallets} />}
    </header>
  );
}
