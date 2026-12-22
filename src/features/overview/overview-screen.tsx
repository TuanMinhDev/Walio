"use client";
import { useQuery } from "@tanstack/react-query";
import type { CSSProperties } from "react";
import { Columns, SectionHead, Sheet } from "@/components/page";
import { TransactionRow } from "@/components/transaction-row";
import { ButtonLink, TextLink } from "@/components/ui/button";
import { Empty, LoadError, Loading } from "@/components/ui/empty";
import { api } from "@/lib/api";
import type { Overview } from "@/lib/types";
import { Attention } from "./attention";
import { BudgetSummary } from "./budget-summary";
import { Hero } from "./hero";
import { SpendingTrend } from "./spending-trend";

export function OverviewScreen() {
  const { data, error, refetch } = useQuery({ queryKey: ["overview"], queryFn: () => api.get<Overview>("/reports/overview") });
  return (
    <div className="flex flex-1 flex-col">
      {/* Nền chuyển sắc bo góc dưới, hai đốm sáng trôi chậm phía sau. */}
      <div className="hero-bg relative isolate overflow-hidden rounded-b-[32px] text-hero-ink shadow-[0_18px_40px_-28px_var(--hero)]">
        <span aria-hidden className="animate-float pointer-events-none absolute -top-24 right-[8%] -z-10 size-72 rounded-full bg-glow/35 blur-3xl" />
        <span aria-hidden className="animate-float pointer-events-none absolute -bottom-28 -left-16 -z-10 size-72 rounded-full bg-hero-2/40 blur-3xl [animation-delay:-7s]" />
        <Hero data={data} />
      </div>
      <Sheet>
        {error && !data ? <LoadError error={error} onRetry={refetch} /> : data ? <Content data={data} /> : <Loading rows={7} />}
      </Sheet>
    </div>
  );
}

function Content({ data }: { data: Overview }) {
  if (!data.recent.length) {
    return (
      <Empty title="Sổ còn trống" text="Ghi khoản thu hoặc chi đầu tiên, số liệu sẽ hiện ở đây.">
        <ButtonLink href="/giao-dich/them">Thêm giao dịch</ButtonLink>
      </Empty>
    );
  }
  return (
    <>
      <Columns><SpendingTrend data={data} /><Attention budget={data.budget} /></Columns>
      <Columns>
        <section>
          <SectionHead title="Giao dịch gần đây"><TextLink href="/giao-dich">Xem tất cả</TextLink></SectionHead>
          <ul className="mt-2 divide-y divide-line">
            {data.recent.map((t, i) => <li key={t.id} className="animate-rise stagger" style={{ "--i": i } as CSSProperties}><TransactionRow transaction={t} /></li>)}
          </ul>
        </section>
        <BudgetSummary budget={data.budget} />
      </Columns>
    </>
  );
}
