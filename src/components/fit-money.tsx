import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";

/** Số tiền lớn: cỡ chữ tối đa là max, tự nhỏ lại khi khung hẹp hoặc số quá dài. */
export function FitMoney({ amount, max, className }: { amount?: number; max: number; className?: string }) {
  const text = amount === undefined ? "…" : formatMoney(amount);
  // Một ký tự rộng khoảng 0,6 lần cỡ chữ. Lấy 130 thay vì 165 để còn khoảng thở.
  const fit = `${(130 / Math.max(text.length, 9)).toFixed(1)}cqw`;
  return (
    <span className="@container block">
      <span className={cn("tabular block whitespace-nowrap", className)} style={{ fontSize: `min(${max}px, ${fit})` }}>{text}</span>
    </span>
  );
}
