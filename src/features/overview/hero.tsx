"use client";
import { ArrowDownLeft, ArrowUpRight, Gauge, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { FitMoney } from "@/components/fit-money";
import { Rosette } from "@/components/rosette";
import { useToday, useUser } from "@/components/user-provider";
import { WalletStack } from "@/components/wallet-card";
import { formatDayTitle } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Overview } from "@/lib/types";
import { QuickCapture } from "../smart-entry/quick-capture";

const STACK_SIZE = 4;

function Figure({ icon: Icon, label, value, tone }: { icon: LucideIcon; label: string; value: string; tone: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-glass px-2.5 py-2.5 ring-1 ring-white/15 backdrop-blur-md sm:px-3">
      <span className={`hidden size-8 shrink-0 place-items-center rounded-full sm:grid ${tone}`}><Icon aria-hidden className="size-[17px]" /></span>
      <span className="min-w-0">
        <dt className="truncate text-[12px] text-hero-mut sm:text-[13px]">{label}</dt>
        <dd className="tabular truncate text-[13.5px] font-semibold sm:text-[16px]">{value}</dd>
      </span>
    </div>
  );
}

const rise = (i: number) => ({ "--i": i }) as CSSProperties;

/** Đầu Tổng quan: lời chào, hai nút ghi nhanh đứng trước tiên, rồi số dư và các ví. */
export function Hero({ data }: { data?: Overview }) {
  const user = useUser();
  const today = useToday();
  const month = Number(today.slice(5, 7));
  const left = data && data.budget.limit - data.budget.spent;
  const money = (value?: number) => (value === undefined ? "…" : formatMoney(value));
  return (
    <header className="page-x relative grid items-start gap-6 pt-4 pb-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12 lg:pt-8 lg:pb-9 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Rosette className="-top-[120px] left-[30%] -z-10 size-[520px] text-rosette opacity-20 lg:-top-[190px] lg:left-[22%] lg:size-[760px]" />
      <div className="relative grid min-w-0 gap-5 lg:gap-6">
        <p className="stagger animate-rise text-[15px] text-hero-mut" style={rise(0)}>
          Chào <b className="text-hero-ink">{user.name}</b>, {formatDayTitle(today, "").replace(",", "").toLowerCase()}. Hôm nay tiêu gì rồi?
        </p>
        <div className="stagger animate-rise" style={rise(1)}><QuickCapture /></div>
        <div className="stagger animate-rise" style={rise(2)}>
          <h1 className="text-[15px] font-normal tracking-normal text-hero-mut lg:text-base">Tổng số dư các ví</h1>
          <FitMoney amount={data?.totalBalance} max={56} countUp className="leading-[1.1] font-semibold tracking-tight" />
          <dl className="mt-3.5 grid grid-cols-3 gap-2 lg:mt-4">
            <Figure icon={ArrowDownLeft} label={`Thu tháng ${month}`} value={money(data?.income)} tone="bg-good-bg text-good" />
            <Figure icon={ArrowUpRight} label={`Chi tháng ${month}`} value={money(data?.expense)} tone="bg-[#fff0e4] text-expense" />
            {(!data || data.budget.limit > 0) && (
              <Figure icon={Gauge} label={left !== undefined && left < 0 ? "Vượt ngân sách" : "Ngân sách còn"} tone={left !== undefined && left < 0 ? "bg-danger-bg text-danger" : "bg-tint text-strong"}
                value={money(left === undefined ? left : Math.abs(left))} />
            )}
          </dl>
        </div>
      </div>
      <div className="stagger relative min-w-0 animate-rise lg:mt-9" style={rise(3)}>
        {data && (
          <Link href="/vi" aria-label="Xem các ví" className="block rounded-[14px] transition-transform hover:-translate-y-0.5">
            <WalletStack wallets={data.wallets.slice(0, STACK_SIZE)} />
            {data.wallets.length > STACK_SIZE && <span className="mt-2 block text-sm text-hero-mut">và {data.wallets.length - STACK_SIZE} ví khác</span>}
          </Link>
        )}
      </div>
    </header>
  );
}
