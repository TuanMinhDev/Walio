import type { BudgetStatus } from "./budget-status";
import type { PushKind } from "./push";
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
  /** Gói thành viên. Admin không có gói (tier rỗng), vì admin không có sổ. */
  plan: UserPlan;
};
/** Gói thành viên, từ rẻ tới đắt. */
export type PlanTier = "plus" | "pro" | "max";
/**
 * Gói của một người. until: hết hạn lúc nào. active: còn hạn, tính lúc đọc. trial: tài khoản cũ đang dùng thử (người mới không có dùng thử nữa).
 * Hết hạn (active false) thì sổ chỉ xem và xuất được, không ghi thêm.
 */
export type UserPlan = { tier: PlanTier | null; until: string | null; trial: boolean; active: boolean };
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
/**
 * Ví trong một việc nói ra: "w:<id>" là ví đang có, "n:<thứ tự>" là ví tạo mới trong cùng câu nói, null là câu chưa nói ví.
 * Mục tiêu tương tự: "g:<id>" mục tiêu đang có, "n:<thứ tự>" mục tiêu tạo trong cùng câu.
 */
export type RefKey = string;
/** Các việc ngoài khoản thu chi mà câu nói yêu cầu. Chưa làm gì cho tới khi người dùng bấm Làm. */
export type VoiceAction =
  | { kind: "wallet"; name: string; type: WalletType; openingBalance: number }
  /** from "income": tiền mới vào (ghi khoản thu vào ví to), không lấy từ ví nào. */
  | { kind: "transfer"; amount: number; date: string; note: string; from: RefKey | "income" | null; to: RefKey | null }
  /** wallet "new": tạo ví Tiết kiệm mới để giữ tiền. */
  | { kind: "goal"; name: string; icon: string; target: number; deadline: string | null; wallet: RefKey | "new" | null }
  | { kind: "goalEntry"; entry: "deposit" | "withdraw"; goal: RefKey | null; amount: number; date: string; wallet: RefKey | null }
  | { kind: "debt"; direction: DebtDirection; person: string; amount: number; date: string; dueDate: string | null; wallet: RefKey | null; note: string }
  /** Lần trả (khoản mình vay) hay lần thu (khoản cho vay) của một khoản nợ đang mở. */
  | { kind: "payment"; debtId: number | null; person: string; amount: number; date: string; wallet: RefKey | null }
  /** Sửa một khoản thu chi đã ghi: before là lúc chưa sửa, after là sau khi sửa. */
  | { kind: "edit"; transactionId: number; before: SmartDraft; after: SmartDraft };
export type VoiceTurn = { role: "user" | "ai"; text: string };
/** ask: AI chưa hiểu rõ, hỏi lại người dùng (kèm vài câu trả lời gợi ý) trước khi đưa ra việc. */
/** notice: lời báo thêm, ví dụ câu nói có lệnh điều khiển mà gói Plus chưa có nên chỉ giữ phần ghi thu chi. */
export type VoiceResult = { transcript: string; drafts: SmartDraft[]; actions: VoiceAction[]; ask: { question: string; options: string[] } | null; notice?: string | null };
export type ReceiptItem = { name: string; amount: number | null };
export type ReceiptResult = { draft: SmartDraft; merchant: string; items: ReceiptItem[]; warnings: string[] };
/** ai: có khóa Gemini dùng được. images: lưu được ảnh hóa đơn lên Cloudinary. credit: lượt AI còn lại, rỗng ở chỗ không cần (admin). */
export type SmartStatus = { ai: boolean; aiMessage: string | null; images: boolean; credit?: AiCreditBrief };

/** Ba việc tính lượt AI: chốt câu nói (kể cả câu trả lời khi AI hỏi lại), đọc hóa đơn, hỏi Trợ lý. */
export type AiKind = "voice" | "receipt" | "assistant";
export type AiUsageCount = Record<AiKind, number>;
/** Một gói đã mua hoặc được tặng còn dùng được. Gói sắp hết hạn đứng trước, cũng là gói bị trừ trước. */
export type AiPack = { id: number; name: string; gift: boolean; credits: number; remaining: number; expiresAt: string };
/**
 * Lượt AI của một người trong tháng (month, theo múi giờ của họ). resetOn: ngày lượt miễn phí làm mới.
 * Trừ lượt miễn phí trước, hết mới trừ gói. unlimited: admin cho dùng không giới hạn, vẫn đếm để xem.
 */
export type AiCredit = {
  month: string;
  resetOn: string;
  unlimited: boolean;
  freeQuota: number;
  freeUsed: number;
  freeLeft: number;
  paidLeft: number;
  left: number;
  usage: AiUsageCount;
  packs: AiPack[];
};
/** open: đã mở mã QR, chưa báo chuyển. pending: đã báo chuyển, chờ admin. paid: đã cộng lượt (mua hoặc tặng). */
export type AiOrderStatus = "open" | "pending" | "paid" | "rejected" | "cancelled";
/**
 * Một lần mua gói hoặc được tặng. code: nội dung chuyển khoản. note: lời nhắn khi tặng, lý do khi từ chối.
 * tier: gói thành viên (credits là lượt AI mỗi tháng của gói, expiresAt là hạn gói sau khi kích hoạt). Rỗng là gói lượt AI cũ.
 * upgrade: đơn nâng cấp giữa chừng, chỉ đổi hạng, giữ nguyên hạn (days là 0, expiresAt là hạn được giữ).
 */
export type AiOrderDto = {
  id: number;
  name: string;
  tier: PlanTier | null;
  upgrade: boolean;
  gift: boolean;
  credits: number;
  price: number;
  days: number;
  code: string | null;
  status: AiOrderStatus;
  remaining: number;
  expiresAt: string | null;
  note: string;
  createdAt: string;
  sentAt: string | null;
  decidedAt: string | null;
};
/** popular: gói được mua nhiều nhất (từ 3 đơn), hiện nhãn Nhiều người chọn. tier rỗng là gói lượt AI cũ, không bán nữa. */
export type AiPlanDto = { id: number; name: string; tier: PlanTier | null; credits: number; price: number; days: number; isActive: boolean; popular: boolean };
/** Lượt AI gọn cho thẻ Hết lượt và chuông: out là hết lượt; pending: đơn đang chờ admin; news: đơn vừa cộng hoặc bị từ chối mấy ngày gần đây. */
export type AiCreditBrief = {
  out: boolean;
  left: number;
  unlimited: boolean;
  freeQuota: number;
  month: string;
  resetOn: string;
  pending: { name: string; credits: number } | null;
  news: AiOrderDto[];
};
/** Màn Gói của người dùng: gói đang dùng, lượt AI tháng này, các gói đang bán. canBuy: admin đã nhập tài khoản nhận tiền. */
export type MyAiPlan = { plan: UserPlan; credit: AiCredit; plans: AiPlanDto[]; canBuy: boolean; history: AiOrderDto[]; upgrades: UpgradeQuote[] };
/** Giá nâng lên một hạng cao hơn ngay lúc này: trả price cho daysLeft ngày còn lại, hạn vẫn tới until. */
export type UpgradeQuote = { tier: PlanTier; price: number; daysLeft: number; until: string; credits: number };
/** Tài khoản nhận tiền mua gói. bin: mã ngân hàng trong VietQR. */
export type AiBank = { bin: string; account: string; holder: string };
/** Tấm chuyển khoản của một đơn: qr là ảnh PNG (data URL) chuẩn VietQR, đã có số tiền và nội dung. */
export type AiPayment = { order: AiOrderDto; bank: AiBank & { name: string }; qr: string };
export type AdminAiOrder = AiOrderDto & { user: { id: number; name: string; handle: string } };
/** Người được admin đặt lượt AI riêng (thay cho lượt theo gói): free null là không đặt số (chỉ bật không giới hạn). */
export type AiCustomQuota = { id: number; name: string; unlimited: boolean; free: number | null };
/**
 * Trang Gói của admin. stats: trong tháng này, số đơn đã cộng (không tính tặng), tiền đã nhận, lượt AI mọi người đã dùng.
 * open: đơn mở mã QR mấy ngày gần đây mà chưa bấm Tôi đã chuyển khoản, phòng khi người dùng chuyển rồi quên bấm.
 */
export type AdminAiOverview = {
  month: string;
  stats: { orders: number; revenue: number; used: number };
  pending: AdminAiOrder[];
  open: AdminAiOrder[];
  recent: AdminAiOrder[];
  plans: AiPlanDto[];
  /** Số người theo từng gói đang còn hạn, và số người đã hết hạn. */
  members: Record<PlanTier, number> & { trial: number; expired: number };
  custom: AiCustomQuota[];
  bank: AiBank | null;
  /** Trang Bảng giá có hiện phần gói Plus, Pro, Max không. */
  showPricingTiers: boolean;
};
/** Một hạng trên trang Bảng giá, lấy từ các gói đang bán. Giá null là hạng đó chưa bán kỳ hạn này. */
export type PublicTier = { tier: PlanTier; month: number | null; year: number | null; credits: number; photos: number };
/**
 * Tab Gói trong modal Người dùng. plan: gói đang dùng. mode: lượt AI theo gói, đặt riêng (custom), hay không giới hạn.
 * planAi: lượt AI mỗi tháng của gói đang dùng. orders: các gói đã kích hoạt hoặc được tặng, mới nhất trước.
 */
export type AccountAi = { plan: UserPlan; planAi: number; credit: AiCredit; mode: "default" | "custom" | "unlimited"; custom: number | null; orders: AiOrderDto[] };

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

/** Thông báo đẩy của một tài khoản: khóa công khai để trình duyệt đăng ký, loại đang bật, các máy đã bật. */
export type PushDeviceDto = { id: number; label: string; endpointHash: string; createdAt: string; lastSentAt: string | null };
export type PushStatus = {
  publicKey: string;
  kinds: { kind: PushKind; on: boolean }[];
  devices: PushDeviceDto[];
};
