"use client";
import { Plus } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { GoalDto } from "@/lib/types";
import { GoalMeter, GoalTile, PaceTag, goalMeta } from "./goal-ui";

/** Thẻ một mục tiêu. Cả thẻ mở trang chi tiết; nút Góp nằm đè lên để góp ngay từ danh sách. */
export function GoalCard({ goal, index, onDeposit }: { goal: GoalDto; index: number; onDeposit: () => void }) {
  return (
    <article className="card animate-rise stagger relative grid gap-3 transition-shadow hover:shadow-[0_1px_2px_#0f172a08,0_22px_40px_-22px_#0f172a40]" style={{ "--i": index } as CSSProperties}>
      <Link href={`/muc-tieu/${goal.id}`} aria-label={`Xem mục tiêu ${goal.name}`} className="absolute inset-0 rounded-[26px]" />
      <div className="flex items-start gap-3.5">
        <GoalTile icon={goal.icon} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="truncate text-[17px] leading-snug font-semibold">{goal.name}</h3>
            <b className="tabular shrink-0 text-[18px] text-strong">{goal.percent}%</b>
          </div>
          <p className="text-[14px] text-mut">{goal.purchase ? `Mua ngày ${formatDate(goal.purchase.date)}` : goal.deadline ? `Hạn ${formatDate(goal.deadline)}` : "Không đặt hạn"}</p>
        </div>
      </div>
      <div>
        <p className="tabular mb-1.5 text-[15px]"><b>{formatMoney(goal.saved)}</b><span className="text-mut"> / {formatMoney(goal.target)}</span></p>
        <GoalMeter goal={goal} />
        <p className="tabular mt-2 text-[14px] text-mut">{goalMeta(goal)}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PaceTag goal={goal} />
        {!goal.purchase && (
          <button type="button" onClick={onDeposit} className="relative inline-flex min-h-10 items-center gap-1.5 rounded-full bg-tint px-4 text-[14.5px] font-semibold text-strong transition-colors hover:bg-track [&_svg]:size-4">
            <Plus aria-hidden strokeWidth={2.4} />Góp
          </button>
        )}
      </div>
    </article>
  );
}
