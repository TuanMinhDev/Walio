"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";

const COUNT_MS = 900;

/** Số chạy từ giá trị cũ tới giá trị mới. Máy bật "giảm chuyển động" thì hiện luôn số cuối. */
function useCountUp(target: number | undefined, enabled: boolean) {
  const [shown, setShown] = useState(enabled ? 0 : target);
  const from = useRef(0);
  useEffect(() => {
    if (target === undefined || !enabled) return;
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : COUNT_MS;
    const start = performance.now();
    const begin = from.current;
    let frame = requestAnimationFrame(function step(now) {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      const eased = 1 - (1 - t) ** 3;
      setShown(Math.round(begin + (target - begin) * eased));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    from.current = target;
    return () => cancelAnimationFrame(frame);
  }, [target, enabled]);
  return enabled ? shown : target;
}

/**
 * Số tiền lớn: cỡ chữ tối đa là max, tự nhỏ lại khi khung hẹp hoặc số quá dài.
 * countUp: số chạy lên khi có dữ liệu. Cỡ chữ tính theo số cuối nên không nhảy.
 */
export function FitMoney({ amount, max, className, countUp }: { amount?: number; max: number; className?: string; countUp?: boolean }) {
  const shown = useCountUp(amount, countUp === true);
  const final = amount === undefined ? "…" : formatMoney(amount);
  const text = amount === undefined || shown === undefined ? "…" : formatMoney(shown);
  // Một ký tự rộng khoảng 0,6 lần cỡ chữ. Lấy 130 thay vì 165 để còn khoảng thở.
  const fit = `${(130 / Math.max(final.length, 9)).toFixed(1)}cqw`;
  return (
    <span className="@container block">
      <span className={cn("tabular block whitespace-nowrap", className)} style={{ fontSize: `min(${max}px, ${fit})` }}>
        {countUp && <span className="sr-only">{final}</span>}
        <span aria-hidden={countUp ? true : undefined}>{text}</span>
      </span>
    </span>
  );
}
