import type { BudgetStatus } from "./budget-status";
import type { ThemeKey } from "./themes";

/** Dữ liệu trao đổi giữa BE và FE. */
export type Role = "user" | "admin";
export type WalletType = "cash" | "bank" | "ewallet" | "savings" | "other";
export type CategoryType = "income" | "expense";
export type TransactionType = "income" | "expense" | "transfer";
export type TransactionSource = "manual" | "voice" | "ocr" | "import" | "recurring";

/** Có email hoặc tên đăng nhập, hoặc cả hai. */
export type CurrentUser = { id: number; email: string | null; username: string | null; name: string; role: Role; currency: string; timezone: string };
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
  /** Ảnh hóa đơn trên Cloudinary. */
  attachmentUrl: string | null;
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

/** Bản nháp giao dịch do AI đọc từ câu nói hoặc ảnh, người dùng xem lại rồi mới lưu. amount 0 là chưa nghe rõ. */
export type SmartDraft = { type: "expense" | "income"; amount: number; note: string; categoryId: number | null; walletId: number | null; date: string };
export type VoiceResult = { transcript: string; drafts: SmartDraft[] };
export type ReceiptItem = { name: string; amount: number | null };
export type ReceiptResult = { draft: SmartDraft; merchant: string; items: ReceiptItem[]; warnings: string[] };
/** ai: có khóa Gemini dùng được. images: lưu được ảnh hóa đơn lên Cloudinary. */
export type SmartStatus = { ai: boolean; aiMessage: string | null; images: boolean };

export type AiKeyDto = {
  id: number;
  label: string;
  hint: string;
  isActive: boolean;
  /** ready: đang dùng được. resting: hết lượt, nghỉ tới cooldownUntil. invalid: khóa sai hoặc bị khóa. */
  state: "ready" | "resting" | "invalid" | "off";
  cooldownUntil: string | null;
  lastError: string | null;
  lastUsedAt: string | null;
  useCount: number;
};
export type AiSettings = { keys: AiKeyDto[]; model: string; defaultModel: string };
export type AiModelOption = { id: string; name: string };
export type CloudSetting = { cloudName: string; apiKey: string; hasSecret: boolean } | null;

export type StoreDto = {
  id: number;
  email: string;
  dbLabel: string;
  cloudName: string | null;
  note: string;
  /** Tài khoản có email này đã đăng ký chưa. */
  accountName: string | null;
  createdAt: string;
};
export type MoveSummary = { wallets: number; categories: number; transactions: number; budgets: number };
