"use client";
import { CalendarClock, Check, ShoppingBag, TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import { useId } from "react";
import { Sticker } from "@/components/sticker";
import { Tag } from "@/components/ui/tag";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/dates";
import { isGoalIcon } from "@/lib/goals";
import { formatMoney } from "@/lib/money";
import type { GoalDto } from "@/lib/types";

/** Hình dán của mục tiêu trên nền nhạt. Hình lạ (DB cũ) thì về heo đất. */
export function GoalTile({ icon, size = "md" }: { icon: string; size?: "sm" | "md" | "lg" }) {
  const box = { sm: "size-10 rounded-[13px]", md: "size-14 rounded-[18px]", lg: "size-16 rounded-[20px]" }[size];
  const px = { sm: 26, md: 38, lg: 44 }[size];
  return (
    <span className={cn("grid shrink-0 place-items-center bg-tint", box)}>
      <Sticker name={isGoalIcon(icon) ? icon : "piggy"} size={px} className="drop-shadow-[0_2px_2px_#0f172a1f]" />
    </span>
  );
}

/** Trạng thái luôn có chữ và biểu tượng, không chỉ dựa vào màu. */
export function PaceTag({ goal }: { goal: GoalDto }) {
  if (goal.purchase) return <Tag tone="good"><ShoppingBag />Đã mua {formatDate(goal.purchase.date)}</Tag>;
  if (goal.pace === "reached") return <Tag tone="good"><Check />Đủ tiền rồi</Tag>;
  if (goal.pace === "onTrack") return <Tag tone="good"><Check />Đúng tiến độ</Tag>;
  if (goal.pace === "behind") return <Tag tone="warn"><TriangleAlert />Chậm {formatMoney(goal.behindBy)}</Tag>;
  if (goal.pace === "overdue") return <Tag tone="danger"><TriangleAlert />Quá hạn {formatDate(goal.deadline!)}</Tag>;
  return <Tag tone="mut"><CalendarClock />Chưa đặt hạn</Tag>;
}

/** Dòng phụ dưới thanh tiến độ: còn thiếu bao nhiêu, mỗi tháng cần góp bao nhiêu. */
export function goalMeta(goal: GoalDto) {
  if (goal.purchase) return `Giá mua ${formatMoney(goal.purchase.amount)}`;
  if (!goal.left) return goal.saved > goal.target ? `Vượt ${formatMoney(goal.saved - goal.target)}` : "Đã đủ số tiền cần";
  return goal.perMonth ? `Còn ${formatMoney(goal.left)} · mỗi tháng ${formatMoney(goal.perMonth)}` : `Còn ${formatMoney(goal.left)}`;
}

/** Thanh tiến độ: đã mua thì màu xanh lá. */
export function GoalMeter({ goal, big }: { goal: GoalDto; big?: boolean }) {
  return (
    <span role="meter" aria-label={`Tiến độ ${goal.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={goal.percent} aria-valuetext={`${goal.percent}%`}
      className={cn("block overflow-hidden rounded-full bg-track", big ? "h-3.5" : "h-2.5")}>
      <span className={cn("animate-grow block h-full origin-left rounded-full", goal.purchase ? "bg-good" : "accent-bg")} style={{ width: `${Math.max(goal.percent, goal.saved > 0 ? 2 : 0)}%` }} />
    </span>
  );
}

/** Vòng tiến độ lớn ở trang chi tiết, hình dán và phần trăm nằm giữa. */
export function GoalRing({ goal }: { goal: GoalDto }) {
  const gradient = useId();
  const r = 64;
  const length = 2 * Math.PI * r;
  return (
    <span className="relative grid size-[156px] shrink-0 place-items-center">
      <svg aria-hidden viewBox="0 0 156 156" className="absolute inset-0 size-full -rotate-90">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={goal.purchase ? "var(--color-good)" : "var(--primary)"} />
            <stop offset="1" stopColor={goal.purchase ? "var(--color-good)" : "var(--accent-2)"} />
          </linearGradient>
        </defs>
        <circle cx="78" cy="78" r={r} fill="none" stroke="var(--track)" strokeWidth="13" />
        <motion.circle cx="78" cy="78" r={r} fill="none" stroke={`url(#${gradient})`} strokeWidth="13" strokeLinecap="round" strokeDasharray={length}
          initial={{ strokeDashoffset: length }} animate={{ strokeDashoffset: length * (1 - goal.percent / 100) }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }} />
      </svg>
      <span className="relative grid justify-items-center">
        <Sticker name={isGoalIcon(goal.icon) ? goal.icon : "piggy"} size={58} className="drop-shadow-[0_3px_3px_#0f172a26]" />
        <b className="tabular text-[19px] leading-tight text-strong">{goal.percent}%</b>
      </span>
    </span>
  );
}
