import { ChartColumn, Database, Gauge, Network, HandCoins, House, Images, KeyRound, LayoutDashboard, List, Menu, Palette, Settings, Sparkles, Target, Users, Wallet, type LucideIcon } from "lucide-react";

/** short: nhãn ngắn cho thanh hẹp ở tablet. */
export type NavItem = { href: string; label: string; short?: string; icon: LucideIcon };

/** Trợ lý AI mở từ nút nổi góc phải dưới, không nằm trên menu. */
export const ASSISTANT_PATH = "/tro-ly";
/** Lịch ảnh món và hóa đơn: trên menu gọi là Lưu trữ. */
const PHOTOS: NavItem = { href: "/anh", label: "Lưu trữ", icon: Images };
export const DAILY: NavItem[] = [
  { href: "/tong-quan", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/giao-dich", label: "Giao dịch", icon: List },
  { href: "/vi", label: "Ví", icon: Wallet },
  { href: "/muc-tieu", label: "Mục tiêu", icon: Target },
  { href: "/ngan-sach", label: "Ngân sách", icon: Gauge },
  { href: "/khoan-no", label: "Khoản nợ", short: "Nợ", icon: HandCoins },
  { href: "/bao-cao", label: "Báo cáo", icon: ChartColumn },
  PHOTOS,
  /** Gói đang dùng, lượt AI tháng này, mua hoặc gia hạn gói. */
  { href: "/goi-ai", label: "Gói", short: "Gói", icon: Sparkles },
];
export const SETTINGS: NavItem = { href: "/cai-dat", label: "Cài đặt", icon: Settings };
export const ADMIN: NavItem = { href: "/quan-tri", label: "Màu giao diện", short: "Màu", icon: Palette };
/** Trang đầu của admin: đăng nhập xong được đưa tới đây. Giữ khớp với ADMIN_HOME trong src/server/auth/guard.ts. */
export const ADMIN_HOME = "/quan-tri/so-do";
/**
 * Các màn của admin. Admin không có sổ thu chi nên chỉ thấy những mục này.
 * Mỗi mục là một danh sách, bấm một dòng mở modal. Riêng Sơ đồ mở trang chi tiết một người (/quan-tri/tai-khoan/<id>).
 */
export const ADMIN_ITEMS: NavItem[] = [
  { href: ADMIN_HOME, label: "Sơ đồ", short: "Sơ đồ", icon: Network },
  { href: "/quan-tri/tai-khoan", label: "Người dùng", short: "Người", icon: Users },
  { href: "/quan-tri/kho-db", label: "Kho DB", short: "DB", icon: Database },
  { href: "/quan-tri/kho-key", label: "Kho key", short: "Key", icon: KeyRound },
  { href: "/quan-tri/kho-anh", label: "Kho ảnh", short: "Ảnh", icon: Images },
  { href: "/quan-tri/goi-ai", label: "Gói", short: "Gói", icon: Sparkles },
  ADMIN,
  { href: "/quan-tri/cai-dat", label: "Cài đặt", short: "Cài đặt", icon: Settings },
];
export const ADD_PATH = "/giao-dich/them";

/** Thanh dưới của điện thoại. Các màn còn lại nằm trong Mục khác. */
export const TABS: NavItem[] = [
  { href: "/tong-quan", label: "Tổng quan", icon: House },
  { href: "/giao-dich", label: "Giao dịch", icon: List },
  PHOTOS,
  { href: "/muc-khac", label: "Mục khác", icon: Menu },
];
/** Những màn điện thoại mở từ Mục khác. */
export const MORE_PATHS = ["/vi", "/muc-tieu", "/ngan-sach", "/khoan-no", "/bao-cao", "/goi-ai"];
/** /quan-tri chỉ sáng khi đứng đúng trang đó, vì các trang quản trị khác nằm bên dưới nó. */
export const isActive = (path: string, href: string) => path === href || (href !== ADMIN.href && path.startsWith(`${href}/`));
