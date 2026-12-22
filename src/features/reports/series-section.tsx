"use client";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ColumnChart } from "@/components/charts/column-chart";
import { Swatch } from "@/components/charts/tooltip";
import { LoadError, Loading } from "@/components/ui/empty";
import { Segmented } from "@/components/ui/segmented";
import { api, withQuery } from "@/lib/api";
import { formatMonth } from "@/lib/dates";
import { formatMoney, moneyUnit } from "@/lib/money";
import type { Period, SeriesPoint } from "@/lib/types";

const TITLES: Record<Period, (month: string) => string> = {
  day: (month) => `Tiền chi từng ngày, ${formatMonth(month)}`,
  week: (month) => `Tiền chi từng tuần, ${formatMonth(month)}`,
  month: (month) => `Thu và chi 6 tháng, tới ${formatMonth(month)}`,
  year: () => "Thu và chi theo năm",
};

export function SeriesSection({ month }: { month: string }) {
  const [period, setPeriod] = useState<Period>("month");
  const { data, error, refetch } = useQuery({
    queryKey: ["series", period, month],
    queryFn: () => api.get<SeriesPoint[]>(withQuery("/reports/series", { period, month })),
  });
  const both = period === "month" || period === "year";
  const title = TITLES[period](month);
  const unit = moneyUnit(Math.max(0, ...(data ?? []).map((p) => Math.max(p.expense, both ? p.income : 0))));
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2>{title}</h2><p className="text-[14.5px] text-mut">{unit.name}</p></div>
        <Segmented label="Xem theo" value={period} onChange={setPeriod} className="w-full sm:w-auto" options={[["day", "Ngày"], ["week", "Tuần"], ["month", "Tháng"], ["year", "Năm"]]} />
      </div>
      {both && <p className="mt-2.5 flex gap-5 text-[14.5px]"><span className="flex items-center gap-2"><Swatch color="income" />Thu</span><span className="flex items-center gap-2"><Swatch color="expense" />Chi</span></p>}
      <div className="mt-3.5 min-h-[230px]">
        {data ? <ColumnChart key={period} points={data} both={both} unit={unit} label={title} /> : error ? <LoadError error={error} onRetry={refetch} /> : <Loading rows={4} />}
      </div>
      {data && <SeriesTable points={data} both={both} title={title} />}
    </section>
  );
}

function SeriesTable({ points, both, title }: { points: SeriesPoint[]; both: boolean; title: string }) {
  const cell = "tabular py-1.5 text-right";
  return (
    <details className="mt-3">
      <summary className="inline-flex min-h-9 items-center text-[15px] font-semibold text-primary">Xem dạng bảng</summary>
      <div className="overflow-x-auto">
        <table className="mt-2 w-full max-w-xl text-[15px] whitespace-nowrap">
          <caption className="sr-only">{title}</caption>
          <thead><tr className="border-b-2 border-ink text-mut"><th className="py-1.5 text-left font-medium">Thời gian</th>{both && <th className="text-right font-medium">Thu</th>}<th className="text-right font-medium">Chi</th></tr></thead>
          <tbody>{points.map((p) => <tr key={p.title} className="border-b border-line"><th scope="row" className="py-1.5 text-left font-normal">{p.title}</th>{both && <td className={cell}>{formatMoney(p.income)}</td>}<td className={cell}>{formatMoney(p.expense)}</td></tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}
