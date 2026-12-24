import type { BudgetStatus } from "./budget-status";
import type { ThemeKey } from "./themes";

/** Dữ liệu trao đổi giữa BE và FE. */
export type Role = "user" | "admin";
export type WalletType = "cash" | "bank" | "ewallet" | "savings" | "other";
export type CategoryType = "income" | "expense";
export type TransactionType = "income" | "expense" | "transfer";
export type TransactionSource = "manual" | "voice" | "ocr" | "import" | "recurring";

/** Có email hoặc tên đăng nhập, hoặc cả hai. */
export type Gender = "male" | "female";
/** birthday: YYYY-MM-DD. avatar: xem avatarSrc trong lib/profile.ts. */
export type CurrentUser = {
  id: number;
  email: string | null;
  username: string | null;
  phone: string | null;
  name: string;
  birthday: string | null;
  gender: Gender | null;
  avatar: string | null;
  role: Role;
  currency: string;
  timezone: string;
  /** Có giá trị khi một admin đang "xem app như người dùng" này: tên admin đó, để hiện thanh báo và nút Thoát. */
  impersonator?: { id: number; name: string } | null;
};
export type WalletDto = { id: number; name: string; type: WalletType; openingBalance: number; balance: number; isArchived: boolean };
/** parentId rỗng là danh mục chính, có giá trị là danh mục phụ của danh mục đó. */
export type CategoryDto = { id: number; name: string; type: CategoryType; icon: string; parentId: number | null; isSystem: boolean };

export type TransactionDto = {
  id: number;
  type: TransactionType;
  amount: number;
  note: string;
  date: string;
  source: TransactionSource;
  wallet: { id: number; name: string };
  toWallet: { id: number; name: string } | null;
  /** Hình riêng của khoản này, rỗng thì dùng hình của danh mục. */
  icon: string | null;
  /** parent: danh mục chính khi giao dịch nằm ở danh mục phụ. */
  category: { id: number; name: string; icon: string; parent: { id: number; name: string } | null } | null;
  /** Ảnh hóa đơn trên Cloudinary. */
  attachmentUrl: string | null;
  /** Mục tiêu tiết kiệm mà giao dịch này góp vào, rút ra hoặc dùng để mua. kind rỗng: đã sửa nên không còn khớp ví của mục tiêu. */
  goal: { id: number; name: string; icon: string; kind: GoalEntryKind | null } | null;
};
/** borrowed: tôi nợ người khác. lent: người khác nợ tôi. */
export type DebtDirection = "borrowed" | "lent";
/** wallet rỗng là lần trả chỉ ghi sổ, không đổi số dư ví nào. */
export type DebtPaymentDto = { id: number; amount: number; date: string; note: string; wallet: { id: number; name: string } | null };
export type DebtDto = {
  id: number;
  direction: DebtDirection;
  person: string;
  note: string;
  amount: number;
  paid: number;
  remaining: number;
  startDate: string;
  dueDate: string | null;
  /** Ví nhận tiền lúc vay, hoặc ví đưa tiền lúc cho vay. */
  wallet: { id: number; name: string } | null;
  isSettled: boolean;
  /** Chưa trả xong mà đã qua ngày hẹn. */
  isOverdue: boolean;
  /** Lần trả mới nhất trước. */
  payments: DebtPaymentDto[];
};
/** borrowed, lent: tổng số còn lại của mỗi chiều. */
export type DebtList = { borrowed: number; lent: number; items: DebtDto[] };

/** reached: đã đủ tiền. noDeadline: không đặt hạn nên không so tiến độ. */
export type GoalPace = "reached" | "onTrack" | "behind" | "overdue" | "noDeadline";
/** deposit: góp vào. withdraw: rút ra. purchase: khoản chi lúc mua món. */
export type GoalEntryKind = "deposit" | "withdraw" | "purchase";
/** Một lần góp, rút hoặc mua, chính là một giao dịch. wallet: ví lấy tiền (góp), ví nhận (rút) hoặc ví chi (mua). */
export type GoalEntryDto = { id: number; kind: GoalEntryKind; amount: number; date: string; note: string; wallet: { id: number; name: string } };
/** Ngày dạng YYYY-MM-DD. saved = start + góp − rút. purchase có giá trị là đã mua. */
export type GoalDto = {
  id: number;
  name: string;
  icon: string;
  note: string;
  target: number;
  start: number;
  saved: number;
  left: number;
  percent: number;
  deadline: string | null;
  createdOn: string;
  /** Ví giữ tiền. Rỗng khi ví đã bị xóa cùng tài khoản. */
  wallet: { id: number; name: string } | null;
  monthsLeft: number | null;
  perMonth: number | null;
  pace: GoalPace;
  behindBy: number;
  purchase: { id: number; date: string; amount: number } | null;
  entries: GoalEntryDto[];
};
/** Ví đang giữ tiền cho các mục tiêu nhưng số dư ít hơn tổng số các mục tiêu đó đang có. */
export type GoalShortfall = { wallet: { id: number; name: string }; balance: number; held: number };
/** saving: tổng số đang để dành của các mục tiêu chưa mua. */
export type GoalList = { saving: number; items: GoalDto[]; shortfalls: GoalShortfall[] };

export type DayTotals = Record<string, { income: number; expense: number }>;
export type TransactionPage = { items: TransactionDto[]; dayTotals: DayTotals; total: number; nextCursor: number | null };

/** Ngân sách đặt theo danh mục chính, spent đã gồm cả các danh mục phụ. memberIds: id danh mục chính và các danh mục phụ của nó. */
export type BudgetItem = {
  categoryId: number;
  name: string;
  icon: string;
  memberIds: number[];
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
/** Theo danh mục chính. children: chia theo danh mục phụ, kèm một dòng "(chung)" cho phần ghi thẳng vào danh mục chính; rỗng nếu không có danh mục phụ nào có tiền. */
export type CategoryAmount = { categoryId: number; name: string; icon: string; current: number; previous: number };
export type CategoryCompare = CategoryAmount & { children: CategoryAmount[] };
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
export type SmartDraft = { type: "expense" | "income"; amount: number; note: string; categoryId: number | null; walletId: number | null; date: string; icon: string | null };
export type VoiceResult = { transcript: string; drafts: SmartDraft[] };
export type ReceiptItem = { name: string; amount: number | null };
export type ReceiptResult = { draft: SmartDraft; merchant: string; items: ReceiptItem[]; warnings: string[] };
/** ai: có khóa Gemini dùng được. images: lưu được ảnh hóa đơn lên Cloudinary. */
export type SmartStatus = { ai: boolean; aiMessage: string | null; images: boolean };

/** Một máy đã bật đăng nhập bằng khuôn mặt hoặc vân tay. */
export type PasskeyDto = { id: string; deviceName: string; createdAt: string; lastUsedAt: string | null };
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

/** Một tài khoản người dùng ở màn quản trị: sổ, ảnh và khóa AI của họ đang ở đâu. */
export type AccountDto = {
  id: number;
  name: string;
  email: string | null;
  username: string | null;
  phone: string | null;
  birthday: string | null;
  gender: Gender | null;
  createdAt: string;
  /** label: máy chủ và tên database riêng; null là sổ ở DB chung. */
  db: { label: string | null };
  /** name: cloud name riêng; null là dùng Cloudinary chung (sharedName, có thể chưa có). */
  images: { name: string | null; sharedName: string | null };
  /** own: số khóa AI riêng, 0 là dùng nhóm khóa chung; ready: số khóa riêng dùng được ngay. */
  ai: { own: number; ready: number };
  note: string;
};
/** Nơi lưu gán trước cho người chưa đăng ký. account: email hoặc tên đăng nhập. dbLabel, cloudName rỗng là dùng thứ chung. */
export type PendingStoreDto = { id: number; account: string; dbLabel: string | null; cloudName: string | null; note: string; createdAt: string };
/** Một DB trong kho cấp tự động: còn trống hoặc đã thành DB riêng của một tài khoản. */
export type StoragePoolDto = { id: number; dbLabel: string; note: string; createdAt: string; assignedTo: { id: number; name: string; handle: string } | null };
export type AccountUsage = { wallets: number; transactions: number; photos: number; debts: number };
/** usage rỗng khi chưa đọc được sổ (DB riêng hỏng), lý do ở usageError. cloudKey: API key của Cloudinary riêng, để điền sẵn. */
export type AccountDetail = AccountDto & { keys: AiKeyDto[]; usage: AccountUsage | null; usageError: string | null; cloudKey: string | null };
/** moved: ảnh đã chép sang Cloudinary mới; kept: ảnh không cần chuyển; leftBehind: ảnh cũ chưa xóa được ở Cloudinary cũ. */
export type ImageMoveSummary = { moved: number; kept: number; leftBehind: number };
export type MoveSummary = { wallets: number; categories: number; transactions: number; budgets: number; debts: number };

/** Ảnh gắn với một giao dịch. receipt: ảnh hóa đơn do AI đọc; moment: ảnh món mua chụp nhanh. */
export type PhotoDto = TransactionDto & { kind: "receipt" | "moment"; thumb: string; large: string };
/** Ảnh của một tháng, gom theo ngày, ngày mới nhất trước. spent: tổng chi của các khoản có ảnh. */
export type PhotoMonth = { month: string; count: number; spent: number; days: { date: string; photos: PhotoDto[] }[] };

/**
 * Một kho trên sơ đồ quản trị. name: tên theo số thứ tự ("DB 1", "Ảnh 2", "Key 3"); label: tên thật để nhận ra.
 * shared: kho chung; missing: kho chung chưa được cài; accounts: số tài khoản đang dùng.
 */
/**
 * free: chưa ai dùng. DB còn trống trong kho tự cấp (poolId), người đăng ký sau sẽ nhận; hoặc kho ảnh đã nhập ở trang Kho ảnh (imageId).
 * note: ghi chú của admin cho kho đó.
 */
export type StoreNode = { id: string; name: string; label: string; shared: boolean; missing?: boolean; accounts: number; free?: boolean; poolId?: number; imageId?: number; note?: string };
/** Một khóa AI trên sơ đồ. Khóa chung dùng cho mọi tài khoản chưa có khóa riêng. */
export type KeyNode = StoreNode & { hint: string; state: AiKeyDto["state"]; useCount: number };
/** Một tài khoản trên sơ đồ. pending: admin gán trước, người đó chưa đăng ký. db, images là id của kho đang dùng; ai là id các khóa đang dùng. */
export type StoreMapAccount = { id: string; userId: number | null; name: string; handle: string; pending: boolean; db: string; images: string; ai: string[] };
export type StoreMap = { accounts: StoreMapAccount[]; databases: StoreNode[]; images: StoreNode[]; keys: KeyNode[] };
