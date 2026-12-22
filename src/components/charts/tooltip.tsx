import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";

export type SeriesColor = "expense" | "income" | "previous";
const SWATCH: Record<SeriesColor, string> = { expense: "bg-expense", income: "bg-income", previous: "bg-previous" };

export function Swatch({ color }: { color: SeriesColor }) {
  return <i aria-hidden className={cn("inline-block size-3 shrink-0 rounded-full", SWATCH[color])} />;
}

type Props = { x: number; width: number; title: string; rows: { color: SeriesColor; label: string; amount: number }[] };

export function ChartTooltip({ x, width, title, rows }: Props) {
  // Đặt về phía còn chỗ để không tràn khung.
  const side = x > width / 2 ? { right: width - x + 12 } : { left: x + 12 };
  return (
    <div className="animate-pop pointer-events-none absolute top-2 z-10 rounded-xl bg-ink/92 px-3 py-2 text-sm whitespace-nowrap text-white shadow-[0_12px_28px_-10px_#0f172a80] backdrop-blur" style={side}>
      <b className="block">{title}</b>
      {rows.map((row) => (
        <span key={row.label} className="flex items-center gap-2">
          <Swatch color={row.color} />{row.label}<b className="tabular ml-auto pl-4">{formatMoney(row.amount)}</b>
        </span>
      ))}
    </div>
  );
}
