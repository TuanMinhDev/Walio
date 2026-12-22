"use client";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useState } from "react";
import { MonthSwitcher } from "@/components/month-switcher";
import { Columns, Page } from "@/components/page";
import { LoadError, Loading } from "@/components/ui/empty";
import { useToday } from "@/components/user-provider";
import { api, withQuery } from "@/lib/api";
import { monthOf } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { MonthReport } from "@/lib/types";
import { DownloadLink } from "../settings/download-link";
import { CategoryComparison } from "./category-comparison";
import { MonthSummary } from "./month-summary";
import { SeriesSection } from "./series-section";

export function ReportScreen() {
  const thisMonth = monthOf(useToday());
  const [month, setMonth] = useState(thisMonth);
  const { data, error, refetch } = useQuery({
    queryKey: ["report", month],
    queryFn: () => api.get<MonthReport>(withQuery("/reports/month", { month })),
    placeholderData: (previous) => previous,
  });
  const ready = data?.month === month ? data : undefined;
  const left = ready ? ready.income - ready.expense : 0;
  return (
    <Page title="Báo cáo" subtitle={ready ? (left >= 0 ? `Tháng ${Number(month.slice(5))} để lại ${formatMoney(left)} sau khi trừ chi` : `Tháng ${Number(month.slice(5))} chi nhiều hơn thu ${formatMoney(-left)}`) : "Đang tải"}
      actions={<><MonthSwitcher month={month} max={thisMonth} onChange={setMonth} /><DownloadLink format="csv" variant="light"><Download aria-hidden className="max-sm:hidden" />Xuất CSV</DownloadLink></>}>
      <SeriesSection month={month} />
      {ready ? <Columns><CategoryComparison report={ready} /><MonthSummary report={ready} /></Columns> : error ? <LoadError error={error} onRetry={refetch} /> : <Loading />}
    </Page>
  );
}
