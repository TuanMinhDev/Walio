import { ChartColumn, Gauge, HandCoins, House, Images, KeyRound, LayoutDashboard, List, Menu, Palette, Settings, Sparkles, Users, Wallet, type LucideIcon } from "lucide-react";

/** short: nhãn ngắn cho thanh hẹp ở tablet. */
export type NavItem = { href: string; label: string; short?: string; icon: LucideIcon };

export const ASSISTANT: NavItem = { href: "/tro-ly", label: "Trợ lý AI", short: "Trợ lý", icon: Sparkles };
export const DAILY: NavItem[] = [
  { href: "/tong-quan", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/giao-dich", label: "Giao dịch", icon: List },
  { href: "/vi", label: "Ví", icon: Wallet },
  { href: "/ngan-sach", label: "Ngân sách", icon: Gauge },
  { href: "/khoan-no", label: "Khoản nợ", short: "Nợ", icon: HandCoins },
  { href: "/bao-cao", label: "Báo cáo", icon: ChartColumn },
  { href: "/anh", label: "Ảnh", icon: Images },
  ASSISTANT,
];
export const SETTINGS: NavItem = { href: "/cai-dat", label: "Cài đặt", icon: Settings };
export const ADMIN: NavItem = { href: "/quan-tri", label: "Màu giao diện", short: "Màu", icon: Palette };
/** Trang đầu của admin: đăng nhập xong được đưa tới đây. */
export const ADMIN_HOME = "/quan-tri/tai-khoan";
/** Các màn của admin. Admin không có sổ thu chi nên chỉ thấy những mục này. */
export const ADMIN_ITEMS: NavItem[] = [
  { href: ADMIN_HOME, label: "Tài khoản", short: "Tài khoản", icon: Users },
  { href: "/quan-tri/dich-vu", label: "Khóa AI và ảnh", short: "Khóa AI", icon: KeyRound },
  ADMIN,
  { href: "/quan-tri/cai-dat", label: "Cài đặt", short: "Cài đặt", icon: Settings },
];
export const ADD_PATH = "/giao-dich/them";

/** Thanh dưới của điện thoại. Các màn còn lại nằm trong Mục khác. */
export const TABS: NavItem[] = [
  { href: "/tong-quan", label: "Tổng quan", icon: House },
  { href: "/giao-dich", label: "Giao dịch", icon: List },
  ASSISTANT,
  { href: "/muc-khac", label: "Mục khác", icon: Menu },
];
/** Những màn điện thoại mở từ Mục khác. */
export const MORE_PATHS = ["/vi", "/ngan-sach", "/khoan-no", "/bao-cao", "/anh"];
/** /quan-tri chỉ sáng khi đứng đúng trang đó, vì các trang quản trị khác nằm bên dưới nó. */
export const isActive = (path: string, href: string) => path === href || (href !== ADMIN.href && path.startsWith(`${href}/`));
