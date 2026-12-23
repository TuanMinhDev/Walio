import type { GoalPace } from "./types";

/** Hình dán chọn được cho mục tiêu. Tên là file public/stickers/<tên>.webp, lưu thẳng vào DB. */
export const GOAL_ICONS = [
  "phone", "laptop", "headphone", "watch", "television", "game", "bike", "car", "house", "plane",
  "ring", "gift", "graduation-cap", "baby", "shirt", "book", "heart-pulse", "piggy",
] as const;
export type GoalIconName = (typeof GOAL_ICONS)[number];
export const isGoalIcon = (icon: string): icon is GoalIconName => (GOAL_ICONS as readonly string[]).includes(icon);

/** Số tháng theo lịch từ tháng của from tới tháng của to. Cùng tháng là 0. Ngày dạng YYYY-MM-DD. */
export function monthsBetween(from: string, to: string) {
  const months = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));
  return months(to) - months(from);
}

/** Số tháng tròn đã trôi qua: 23/12 tới 05/02 là 1 tháng (mới qua 23/01). */
function fullMonthsPassed(from: string, to: string) {
  const months = monthsBetween(from, to) - (Number(to.slice(8)) < Number(from.slice(8)) ? 1 : 0);
  return Math.max(0, months);
}

/** Làm tròn lên tới nghìn đồng, để số gợi ý góp mỗi tháng dễ đọc và không thiếu. */
const roundUpThousand = (n: number) => Math.ceil(n / 1000) * 1000;

export type GoalPlanInput = { target: number; start: number; saved: number; createdOn: string; deadline: string | null; today: string };
export type GoalPlan = {
  left: number;
  percent: number;
  /** Số tháng còn lại để góp, tính cả tháng của hạn. Rỗng khi không đặt hạn hoặc đã đủ. */
  monthsLeft: number | null;
  /** Mỗi tháng cần góp bao nhiêu để kịp hạn. Rỗng khi không đặt hạn hoặc đã đủ. */
  perMonth: number | null;
  pace: GoalPace;
  /** Đang chậm bao nhiêu so với kế hoạch góp đều mỗi tháng. */
  behindBy: number;
};

/**
 * Kế hoạch của một mục tiêu. Kế hoạch là góp đều mỗi tháng từ lúc tạo tới tháng của hạn:
 * sau k tháng tròn phải có start + (target − start) × k / tổng số tháng. Có ít hơn thế là đang chậm.
 */
export function goalPlan({ target, start, saved, createdOn, deadline, today }: GoalPlanInput): GoalPlan {
  const left = Math.max(0, target - saved);
  const percent = target > 0 ? Math.min(100, Math.floor((saved / target) * 100)) : 0;
  const base = { left, percent, monthsLeft: null, perMonth: null, behindBy: 0 };
  if (!left) return { ...base, pace: "reached" };
  if (!deadline) return { ...base, pace: "noDeadline" };
  if (deadline < today) return { ...base, pace: "overdue" };

  const monthsLeft = Math.max(1, monthsBetween(today, deadline));
  const total = Math.max(1, monthsBetween(createdOn, deadline));
  const passed = Math.min(total, fullMonthsPassed(createdOn, today));
  const expected = start + ((target - start) * passed) / total;
  const behindBy = Math.max(0, Math.round(expected - saved));
  return { left, percent, monthsLeft, perMonth: roundUpThousand(left / monthsLeft), pace: behindBy > 0 ? "behind" : "onTrack", behindBy };
}
