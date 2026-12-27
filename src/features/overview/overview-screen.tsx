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
import { GoalStrip } from "../goals/goal-strip";
import { RecentPhotos } from "../photos/recent-photos";
import { Hero } from "./hero";
import { SpendingTrend } from "./spending-trend";
import { Tour } from "../tour/tour";

export function OverviewScreen() {
  const { data, error, refetch } = useQuery({ queryKey: ["overview"], queryFn: () => api.get<Overview>("/reports/overview") });
  return (
    <div className="flex flex-1 flex-col">
      <Hero data={data} />
      {/* Tờ nội dung bo góc trên, đè lên mép dưới của phần đầu. */}
      <div className="relative -mt-8 flex flex-1 flex-col rounded-t-[30px] bg-canvas md:rounded-t-[38px]">
        <Sheet>
          {error && !data ? <LoadError error={error} onRetry={refetch} /> : data ? <Content data={data} /> : <Loading rows={7} />}
        </Sheet>
      </div>
      <Tour />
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
      <GoalStrip />
      <RecentPhotos />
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
