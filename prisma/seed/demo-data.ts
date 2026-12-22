import type { TransactionType, WalletType } from "../../src/lib/types";

/** ngày, loại, nghìn đồng, danh mục, ghi chú, ví, ví nhận */
export type DemoRow = [number, TransactionType, number, string, string, string, string?];

// Số dư đầu là số dư trước 6 tháng dữ liệu mẫu, để hôm nay khớp bản thiết kế.
export const WALLETS: { name: string; type: WalletType; opening: number }[] = [
  { name: "Ngân hàng", type: "bank", opening: 12_600 },
  { name: "Tiền mặt", type: "cash", opening: 850 },
  { name: "Ví điện tử", type: "ewallet", opening: 480 },
  { name: "Tiết kiệm", type: "savings", opening: 0 },
];

export const BUDGET: Record<string, number> = {
  "Nhà cửa": 2500, "Ăn uống": 3000, "Hóa đơn": 1000, "Đi lại": 900, "Mua sắm": 1200, "Giải trí": 600, "Sức khỏe": 800,
};

/** Một tháng gọn: lương, tiền nhà và tổng từng nhóm, phần để dành chuyển sang ví tiết kiệm. */
const plain = (income: number, food: number, bills: number, travel: number, shopping: number, fun: number, health: number): DemoRow[] => [
  [5, "income", income, "Lương", "Lương", "Ngân hàng"],
  [5, "transfer", 5000, "", "Để dành", "Ngân hàng", "Tiết kiệm"],
  [3, "expense", 2500, "Nhà cửa", "Tiền nhà", "Ngân hàng"],
  [9, "expense", bills, "Hóa đơn", "Điện, nước, Internet", "Ngân hàng"],
  [12, "expense", Math.round(food * 0.4), "Ăn uống", "Siêu thị", "Ngân hàng"],
  [24, "expense", food - Math.round(food * 0.4), "Ăn uống", "Ăn ngoài và đi chợ", "Ngân hàng"],
  [16, "expense", travel, "Đi lại", "Xăng xe", "Ngân hàng"],
  [20, "expense", shopping, "Mua sắm", "Đồ dùng", "Ngân hàng"],
  [22, "expense", fun, "Giải trí", "Xem phim, nghe nhạc", "Ngân hàng"],
  [26, "expense", health, "Sức khỏe", "Thuốc và khám", "Ngân hàng"],
];
/** Từ 5 tháng trước tới 2 tháng trước. Tổng chi 7.900, 8.300, 7.600, 8.800 nghìn. */
export const HISTORY: DemoRow[][] = [
  plain(15000, 2300, 720, 650, 980, 450, 300),
  plain(15000, 2500, 760, 600, 1290, 400, 250),
  plain(16200, 2200, 700, 620, 830, 450, 300),
  plain(15000, 2600, 740, 680, 1480, 500, 300),
];
/** Tổng chi 7.200 nghìn. */
export const PREVIOUS_MONTH: DemoRow[] = plain(16000, 2130, 710, 610, 640, 410, 200);

/** Tổng chi 8.500, tổng thu 16.800 nghìn khi đủ tới ngày 21. */
export const THIS_MONTH: DemoRow[] = [
  [1, "expense", 45, "Ăn uống", "Ăn trưa", "Tiền mặt"], [1, "expense", 80, "Đi lại", "Đổ xăng", "Tiền mặt"],
  [2, "expense", 185, "Ăn uống", "Đi chợ", "Tiền mặt"], [2, "expense", 59, "Giải trí", "Gói nghe nhạc", "Ví điện tử"],
  [3, "expense", 2500, "Nhà cửa", "Tiền nhà", "Ngân hàng"], [3, "expense", 35, "Ăn uống", "Cà phê", "Tiền mặt"],
  [4, "expense", 50, "Ăn uống", "Ăn trưa", "Tiền mặt"], [4, "expense", 62, "Đi lại", "Xe công nghệ", "Ví điện tử"],
  [5, "income", 15000, "Lương", "Lương tháng trước", "Ngân hàng"], [5, "transfer", 3000, "", "Để dành", "Ngân hàng", "Tiết kiệm"],
  [5, "expense", 320, "Ăn uống", "Lẩu với bạn", "Ngân hàng"],
  [6, "expense", 210, "Ăn uống", "Đi chợ", "Tiền mặt"], [6, "expense", 590, "Mua sắm", "Áo khoác", "Ngân hàng"],
  [6, "transfer", 1500, "", "Rút tiền mặt", "Ngân hàng", "Tiền mặt"],
  [7, "expense", 45, "Ăn uống", "Ăn trưa", "Tiền mặt"], [7, "expense", 80, "Đi lại", "Đổ xăng", "Tiền mặt"],
  [8, "expense", 30, "Ăn uống", "Cà phê", "Tiền mặt"], [8, "expense", 220, "Hóa đơn", "Internet", "Ngân hàng"],
  [9, "expense", 50, "Ăn uống", "Ăn trưa", "Tiền mặt"], [9, "expense", 48, "Đi lại", "Xe công nghệ", "Ví điện tử"],
  [9, "expense", 350, "Sức khỏe", "Khám răng", "Ngân hàng"],
  [10, "expense", 265, "Ăn uống", "Siêu thị", "Ngân hàng"], [10, "expense", 95, "Hóa đơn", "Tiền nước", "Ví điện tử"],
  [10, "transfer", 600, "", "Nạp ví điện tử", "Ngân hàng", "Ví điện tử"],
  [11, "expense", 45, "Ăn uống", "Trà sữa", "Ví điện tử"], [11, "expense", 150, "Đi lại", "Vé xe khách", "Ngân hàng"],
  [12, "expense", 50, "Ăn uống", "Phở sáng", "Tiền mặt"], [12, "expense", 420, "Hóa đơn", "Tiền điện", "Ngân hàng"],
  [12, "expense", 190, "Giải trí", "Vé xem phim", "Ví điện tử"],
  [13, "expense", 190, "Ăn uống", "Đi chợ", "Tiền mặt"], [13, "expense", 450, "Mua sắm", "Giày chạy bộ", "Ngân hàng"],
  [14, "income", 1800, "Làm thêm", "Thiết kế logo", "Ngân hàng"], [14, "expense", 45, "Ăn uống", "Ăn trưa", "Tiền mặt"],
  [14, "expense", 80, "Đi lại", "Đổ xăng", "Tiền mặt"],
  [15, "expense", 35, "Ăn uống", "Cháo", "Tiền mặt"], [15, "expense", 150, "Sức khỏe", "Thuốc cảm", "Tiền mặt"],
  [16, "expense", 240, "Ăn uống", "Siêu thị", "Ngân hàng"],
  [17, "expense", 50, "Ăn uống", "Ăn trưa", "Tiền mặt"], [17, "expense", 55, "Đi lại", "Xe công nghệ", "Ví điện tử"],
  [18, "expense", 55, "Ăn uống", "Bún bò", "Tiền mặt"], [18, "expense", 136, "Giải trí", "Chơi board game", "Tiền mặt"],
  [19, "expense", 280, "Ăn uống", "Tiệc cuối năm", "Ngân hàng"], [19, "expense", 250, "Mua sắm", "Quà tặng bạn", "Ví điện tử"],
  [20, "expense", 150, "Ăn uống", "Đi chợ", "Tiền mặt"], [20, "expense", 85, "Đi lại", "Đổ xăng", "Tiền mặt"],
  [21, "expense", 35, "Ăn uống", "Bữa sáng", "Tiền mặt"], [21, "expense", 40, "Ăn uống", "Trái cây", "Tiền mặt"],
];
