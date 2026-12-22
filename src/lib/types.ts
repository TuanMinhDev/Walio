import type { BudgetStatus } from "./budget-status";
import type { ThemeKey } from "./themes";

/** Dữ liệu trao đổi giữa BE và FE. */
export type Role = "user" | "admin";
export type WalletType = "cash" | "bank" | "ewallet" | "savings" | "other";
export type CategoryType = "income" | "expense";
export type TransactionType = "income" | "expense" | "transfer";
export type TransactionSource = "manual" | "voice" | "ocr" | "import" | "recurring";

export type CurrentUser = { id: number; email: string; name: string; role: Role; currency: string; timezone: string };
export type WalletDto = { id: number; name: string; type: WalletType; openingBalance: number; balance: number; isArchived: boolean };
export type CategoryDto = { id: number; name: string; type: CategoryType; icon: string; isSystem: boolean };

export type TransactionDto = {
  id: number;
  type: TransactionType;
  amount: number;
  note: string;
  date: string;
  source: TransactionSource;
  wallet: { id: number; name: string };
  toWallet: { id: number; name: string } | null;
  category: { id: number; name: string; icon: string } | null;
};
export type DayTotals = Record<string, { income: number; expense: number }>;
export type TransactionPage = { items: TransactionDto[]; dayTotals: DayTotals; total: number; nextCursor: number | null };

export type BudgetItem = {
  categoryId: number;
  name: string;
  icon: string;
  spent: number;
  limit: number | null;
  status: BudgetStatus | null;
};
export type BudgetMonth = {
  month: string;
  /** Ngân sách tổng tự đặt. Rỗng thì lấy tổng các danh mục. */
  explicitTotal: number | null;
  limit: number;
  spent: number;
  status: BudgetStatus | null;
  daysLeft: number;
  daysPassed: number;
  daysInMonth: number;
  items: BudgetItem[];
};

export type Overview = {
  month: string;
  today: string;
  totalBalance: number;
  wallets: WalletDto[];
  income: number;
  expense: number;
  previousExpense: number;
  /** Tiền chi cộng dồn theo ngày, phần tử đầu là ngày 1. */
  cumulative: { current: number[]; previous: number[] };
  budget: BudgetMonth;
  recent: TransactionDto[];
};

export type Period = "day" | "week" | "month" | "year";
export type SeriesPoint = { label: string; title: string; income: number; expense: number };
export type CategoryCompare = { categoryId: number; name: string; icon: string; current: number; previous: number };
export type MonthReport = {
  month: string;
  income: number;
  expense: number;
  averagePerDay: number;
  largest: TransactionDto | null;
  categories: CategoryCompare[];
};

export type ThemeSetting = { theme: ThemeKey; updatedAt: string | null; updatedBy: string | null };
