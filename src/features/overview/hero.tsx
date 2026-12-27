"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { FitMoney } from "@/components/fit-money";
import { Rosette } from "@/components/rosette";
import { useToday } from "@/components/user-provider";
import { WalletStack } from "@/components/wallet-card";
import { formatCompact, formatMoney } from "@/lib/money";
import type { Overview } from "@/lib/types";
import { Greeting } from "./greeting";
import { overviewNotices } from "./notices";
import { QuickCapture } from "../smart-entry/quick-capture";
import { aiNotices } from "../ai-plans/ai-notices";
import { useSmartStatus } from "../smart-entry/use-smart-status";

const STACK_SIZE = 4;
const RISE = { type: "spring", stiffness: 260, damping: 26 } as const;

/** amount rỗng là đang tải. Màn dưới 400 px hiện số gọn ("16,8 tr") cho khỏi bị cắt. */
function Figure({ label, amount }: { label: string; amount?: number }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-[12.5px] text-hero-mut sm:text-[14px]">{label}</dt>
      <dd className="tabular truncate text-[15px] font-semibold sm:text-[18px]">
        {amount === undefined ? "…" : <><span className="min-[400px]:hidden">{formatCompact(amount)}</span><span className="hidden min-[400px]:inline">{formatMoney(amount)}</span></>}
      </dd>
    </div>
  );
}

/**
 * Đầu Tổng quan trên nền màu: lời chào và thông báo, tổng số dư, thu chi của tháng, ba cách ghi nhanh, rồi chồng thẻ ví.
 * Màn rộng thì chồng thẻ ví sang cột phải.
 */
export function Hero({ data }: { data?: Overview }) {
  const today = useToday();
  const month = Number(today.slice(5, 7));
  const left = data && data.budget.limit - data.budget.spent;
  const count = data?.wallets.length;
  // Thông báo về lượt AI (vừa được cộng, sắp hết) đứng trước các thông báo của sổ.
  const status = useSmartStatus();
  return (
    <header className="hero-bg relative isolate overflow-hidden pb-14 text-hero-ink md:pb-16">
      <span aria-hidden className="animate-float pointer-events-none absolute -top-24 right-[8%] -z-10 size-72 rounded-full bg-glow/30 blur-3xl" />
      <Rosette className="-top-[120px] left-[30%] -z-10 size-[520px] text-rosette opacity-20 lg:-top-[190px] lg:left-[22%] lg:size-[760px]" />
      <div className="page-x grid grid-cols-[minmax(0,1fr)] gap-5 pt-4 md:pt-8">
        <Greeting notices={data && [...aiNotices(status.data?.credit), ...overviewNotices(data)]} />
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_400px]">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={RISE} className="grid min-w-0 gap-4 lg:gap-5">
            <div data-tour="balance" className="grid gap-4 lg:gap-5">
              <div>
                <h2 className="text-[15px] font-normal text-hero-mut md:text-base">{count ? `Tổng số dư ${count} ví` : "Tổng số dư các ví"}</h2>
                <FitMoney amount={data?.totalBalance} max={56} countUp className="leading-[1.1] font-semibold tracking-tight" />
              </div>
              <dl className="grid grid-cols-3 gap-3">
                <Figure label={`Thu tháng ${month}`} amount={data?.income} />
                <Figure label={`Chi tháng ${month}`} amount={data?.expense} />
                {(!data || data.budget.limit > 0) && <Figure label={left !== undefined && left < 0 ? "Vượt ngân sách" : "Ngân sách còn"} amount={left === undefined ? left : Math.abs(left)} />}
              </dl>
            </div>
            <QuickCapture />
          </motion.div>
          {data && data.wallets.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ ...RISE, delay: 0.12 }} className="min-w-0">
              <Link href="/vi" aria-label="Xem các ví" data-tour="wallets" className="block rounded-[22px] transition-transform hover:-translate-y-0.5">
                <WalletStack wallets={data.wallets.slice(0, STACK_SIZE)} />
              </Link>
              {data.wallets.length > STACK_SIZE && <Link href="/vi" className="mt-2 block text-sm text-hero-mut">và {data.wallets.length - STACK_SIZE} ví khác</Link>}
            </motion.div>
          )}
        </div>
      </div>
    </header>
  );
}
