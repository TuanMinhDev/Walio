import { categoryTree, mainIds } from "@/lib/category-tree";
import { addMonths, daysInMonth, daysPassed, monthRange } from "@/lib/dates";
import type { CategoryAmount, CategoryCompare, MonthReport, Overview } from "@/lib/types";
import { budgetRepo } from "../budgets/repo";
import { getBudgetMonth, rollUp } from "../budgets/service";
import { categoryRepo } from "../categories/repo";
import { transactionRepo } from "../transactions/repo";
import { toTransactionDto } from "../transactions/service";
import { listWallets } from "../wallets/service";
import { reportRepo, type Flow } from "./repo";

const RECENT_COUNT = 6;
const EMPTY: Flow = { income: 0, expense: 0 };

function cumulativeExpense(flows: Map<string, Flow>, month: string, days: number) {
  let running = 0;
  return Array.from({ length: days }, (_, i) => (running += flows.get(`${month}-${String(i + 1).padStart(2, "0")}`)?.expense ?? 0));
}

export async function getOverview(userId: number, month: string, today: string): Promise<Overview> {
  const previousMonth = addMonths(month, -1);
  const [wallets, budget, flows, monthly, recent] = await Promise.all([
    listWallets(userId),
    getBudgetMonth(userId, month, today),
    reportRepo.byDay(userId, monthRange(previousMonth).from, monthRange(month).to),
    reportRepo.byMonth(userId, monthRange(previousMonth).from, monthRange(month).to),
    transactionRepo.page(userId, { limit: RECENT_COUNT }),
  ]);
  const { income, expense } = monthly.get(month) ?? EMPTY;
  return {
    month, today, income, expense, budget,
    previousExpense: monthly.get(previousMonth)?.expense ?? 0,
    // Ví đã cất vẫn tính vào tổng, nếu không tiền sẽ biến mất khỏi sổ.
    totalBalance: wallets.reduce((sum, w) => sum + w.balance, 0),
    wallets: wallets.filter((w) => !w.isArchived),
    cumulative: {
      current: cumulativeExpense(flows, month, daysPassed(month, today)),
      previous: cumulativeExpense(flows, previousMonth, daysInMonth(previousMonth)),
    },
    recent: recent.slice(0, RECENT_COUNT).map(toTransactionDto),
  };
}

export async function getMonthReport(userId: number, month: string, today: string): Promise<MonthReport> {
  const [monthly, current, previous, categories, largest] = await Promise.all([
    reportRepo.byMonth(userId, monthRange(month).from, monthRange(month).to),
    budgetRepo.spentByCategory(userId, month),
    budgetRepo.spentByCategory(userId, addMonths(month, -1)),
    categoryRepo.list(userId),
    reportRepo.largestExpense(userId, month),
  ]);
  const { income, expense } = monthly.get(month) ?? EMPTY;
  return {
    month, income, expense,
    averagePerDay: Math.round(expense / Math.max(1, daysPassed(month, today))),
    largest: largest && toTransactionDto(largest),
    categories: compareByCategory(categories, current, previous),
  };
}

type CategoryRow = { id: number; name: string; icon: string; parentId: number | null };
const byCurrent = (a: CategoryAmount, b: CategoryAmount) => b.current - a.current;

/** Mỗi danh mục chính có tiền trong hai tháng, kèm phần chia theo danh mục phụ khi có danh mục phụ có tiền. */
export function compareByCategory(categories: CategoryRow[], current: Map<number | null, number>, previous: Map<number | null, number>): CategoryCompare[] {
  const main = mainIds(categories);
  const [mainNow, mainBefore] = [rollUp(current, main), rollUp(previous, main)];
  const amount = (c: CategoryRow, now: Map<number | null, number>, before: Map<number | null, number>, name = c.name): CategoryAmount =>
    ({ categoryId: c.id, name, icon: c.icon, current: now.get(c.id) ?? 0, previous: before.get(c.id) ?? 0 });
  return categoryTree(categories)
    .map((c) => {
      const subs = c.children.map((child) => amount(child, current, previous)).filter((s) => s.current || s.previous);
      const direct = amount(c, current, previous, `${c.name} (chung)`);
      const children = subs.length ? [...subs, ...(direct.current || direct.previous ? [direct] : [])].sort(byCurrent) : [];
      return { ...amount(c, mainNow, mainBefore), children };
    })
    .filter((c) => c.current || c.previous)
    .sort(byCurrent);
}
