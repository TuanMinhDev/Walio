"use client";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Gauge, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { FitMoney } from "@/components/fit-money";
import { Rosette } from "@/components/rosette";
import { useToday, useUser } from "@/components/user-provider";
import { WalletStack } from "@/components/wallet-card";
import { cn } from "@/lib/cn";
import { formatDayTitle } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Overview } from "@/lib/types";

const STACK_SIZE = 4;
const QUICK = [
  { type: "chi", label: "Khoản chi", icon: ArrowUpRight },
  { type: "thu", label: "Khoản thu", icon: ArrowDownLeft },
  { type: "chuyen", label: "Chuyển ví", icon: ArrowLeftRight },
];

function Figure({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-[13px] text-hero-mut sm:text-sm"><Icon aria-hidden className="hidden size-[17px] sm:block" />{label}</dt>
      <dd className="tabular text-[15.5px] font-semibold sm:text-[19px]">{value}</dd>
    </div>
  );
}

export function Hero({ data }: { data?: Overview }) {
  const user = useUser();
  const today = useToday();
  const month = Number(today.slice(5, 7));
  const left = data && data.budget.limit - data.budget.spent;
  const money = (value?: number) => (value === undefined ? "…" : formatMoney(value));
  return (
    <header className="page-x relative grid items-end gap-6 overflow-hidden pt-4 pb-7 text-hero-ink lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12 lg:pt-8 lg:pb-9 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Rosette className="-top-[120px] left-[30%] size-[520px] text-rosette opacity-30 lg:-top-[190px] lg:left-[22%] lg:size-[760px]" />
      <div className="relative min-w-0">
        <p className="text-[15px] text-hero-mut">Chào {user.name}. {formatDayTitle(today, "").replace(",", "")}</p>
        <h1 className="mt-3 text-[15px] font-normal tracking-normal text-hero-mut lg:mt-6 lg:text-base">Tổng số dư các ví</h1>
        <FitMoney amount={data?.totalBalance} max={60} className="leading-[1.1] font-semibold tracking-tight" />
        <dl className="mt-4 flex flex-wrap justify-between gap-x-4 gap-y-2 sm:justify-start sm:gap-x-9 lg:mt-6">
          <Figure icon={ArrowDownLeft} label={`Thu tháng ${month}`} value={money(data?.income)} />
          <Figure icon={ArrowUpRight} label={`Chi tháng ${month}`} value={money(data?.expense)} />
          {(!data || data.budget.limit > 0) && (
            <Figure icon={Gauge} label={left !== undefined && left < 0 ? "Vượt ngân sách" : "Ngân sách còn"} value={money(left === undefined ? left : Math.abs(left))} />
          )}
        </dl>
        <div className="mt-5 flex gap-2 lg:mt-7 lg:gap-2.5">
          {QUICK.map(({ type, label, icon: Icon }, i) => (
            <Link key={type} href={`/giao-dich/them?loai=${type}`} className={cn("flex h-[50px] flex-1 items-center justify-center gap-2 rounded-xl px-2 text-[14.5px] font-semibold whitespace-nowrap hover:brightness-105 sm:flex-none sm:px-5 sm:text-base", i ? "bg-glass" : "bg-cta text-cta-ink")}>
              <Icon aria-hidden className="hidden size-5 min-[430px]:block" />{label}
            </Link>
          ))}
        </div>
      </div>
      <div className="relative min-w-0">
        {data && (
          <Link href="/vi" aria-label="Xem các ví" className="block rounded-[14px]">
            <WalletStack wallets={data.wallets.slice(0, STACK_SIZE)} />
            {data.wallets.length > STACK_SIZE && <span className="mt-2 block text-sm text-hero-mut">và {data.wallets.length - STACK_SIZE} ví khác</span>}
          </Link>
        )}
      </div>
    </header>
  );
}
