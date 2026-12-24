import { budgetStatus } from "@/lib/budget-status";
import { categoryTree, mainIds } from "@/lib/category-tree";
import { addMonths, daysInMonth, daysPassed } from "@/lib/dates";
import type { BudgetMonth } from "@/lib/types";
import { badRequest, conflict } from "@/server/http/errors";
import { categoryRepo } from "../categories/repo";
import { budgetRepo } from "./repo";
import type { BudgetInput } from "./schema";

/** Cộng tiền của danh mục phụ vào danh mục chính. Khóa null (giao dịch không danh mục) giữ nguyên. */
export function rollUp(amounts: Map<number | null, number>, main: Map<number, number>) {
  const total = new Map<number | null, number>();
  for (const [id, amount] of amounts) {
    const key = id === null ? null : (main.get(id) ?? id);
    total.set(key, (total.get(key) ?? 0) + amount);
  }
  return total;
}

export async function getBudgetMonth(userId: number, month: string, today: string): Promise<BudgetMonth> {
  const [rows, spentMap, categories] = await Promise.all([
    budgetRepo.list(userId, month),
    budgetRepo.spentByCategory(userId, month),
    categoryRepo.list(userId),
  ]);
  const limits = new Map(rows.map((r) => [r.categoryId, Number(r.amount)]));
  const spentByMain = rollUp(spentMap, mainIds(categories));
  const items = categoryTree(categories.filter((c) => c.type === "expense")).map((c) => {
    const spent = spentByMain.get(c.id) ?? 0;
    const limit = limits.get(c.id) ?? null;
    const memberIds = [c.id, ...c.children.map((child) => child.id)];
    return { categoryId: c.id, name: c.name, icon: c.icon, memberIds, spent, limit, status: limit ? budgetStatus(spent, limit) : null };
  });

  const explicitTotal = limits.get(null) ?? null;
  const limit = explicitTotal ?? items.reduce((sum, i) => sum + (i.limit ?? 0), 0);
  const spent = [...spentMap.values()].reduce((sum, v) => sum + v, 0);
  const passed = daysPassed(month, today);
  return {
    month, explicitTotal, limit, spent, items,
    status: limit ? budgetStatus(spent, limit) : null,
    daysPassed: passed,
    daysInMonth: daysInMonth(month),
    daysLeft: daysInMonth(month) - passed,
  };
}

export async function saveBudgetMonth(userId: number, { month, total, items }: BudgetInput) {
  // Ngân sách chỉ đặt cho danh mục chính.
  const allowed = new Set((await categoryRepo.list(userId)).filter((c) => c.type === "expense" && c.parentId === null).map((c) => c.id));
  if (items.some((i) => !allowed.has(i.categoryId))) throw badRequest("Danh mục không hợp lệ", "items");
  const rows = items.flatMap((i) => (i.limit ? [{ categoryId: i.categoryId as number | null, amount: BigInt(i.limit) }] : []));
  if (total) rows.push({ categoryId: null, amount: BigInt(total) });
  await budgetRepo.replace(userId, month, rows);
}

/** Chép hạn mức tháng trước, chỉ khi tháng này chưa đặt gì. */
export async function copyFromPreviousMonth(userId: number, month: string) {
  if ((await budgetRepo.list(userId, month)).length) throw conflict("Tháng này đã có ngân sách");
  const previous = await budgetRepo.list(userId, addMonths(month, -1));
  if (!previous.length) throw badRequest("Tháng trước chưa đặt ngân sách");
  await budgetRepo.replace(userId, month, previous);
}
