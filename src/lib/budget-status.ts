export type BudgetStatus = "ok" | "near" | "full" | "over";
export const NEAR_PERCENT = 80;

/** Dưới 80%: ổn. Từ 80%: sắp hết. Đúng 100%: dùng đủ. Trên 100%: vượt. */
export function budgetStatus(spent: number, limit: number): BudgetStatus {
  if (spent > limit) return "over";
  if (spent === limit) return "full";
  return spent * 100 >= limit * NEAR_PERCENT ? "near" : "ok";
}
