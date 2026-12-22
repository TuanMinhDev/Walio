import { addMonths, daysInMonth, daysPassed, monthRange } from "@/lib/dates";
import type { MonthReport, Overview } from "@/lib/types";
import { budgetRepo } from "../budgets/repo";
import { getBudgetMonth } from "../budgets/service";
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
    categories: categories
      .filter((c) => current.get(c.id) || previous.get(c.id))
      .map((c) => ({ categoryId: c.id, name: c.name, icon: c.icon, current: current.get(c.id) ?? 0, previous: previous.get(c.id) ?? 0 }))
      .sort((a, b) => b.current - a.current),
  };
}
