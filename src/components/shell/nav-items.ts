import { ChartColumn, Gauge, House, LayoutDashboard, List, Menu, Palette, Settings, Wallet, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const DAILY: NavItem[] = [
  { href: "/tong-quan", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/giao-dich", label: "Giao dịch", icon: List },
  { href: "/vi", label: "Ví", icon: Wallet },
  { href: "/ngan-sach", label: "Ngân sách", icon: Gauge },
  { href: "/bao-cao", label: "Báo cáo", icon: ChartColumn },
];
export const SETTINGS: NavItem = { href: "/cai-dat", label: "Cài đặt", icon: Settings };
export const ADMIN: NavItem = { href: "/quan-tri", label: "Màu giao diện", icon: Palette };
export const ADD_PATH = "/giao-dich/them";

export const TABS: NavItem[] = [
  { href: "/tong-quan", label: "Tổng quan", icon: House },
  { href: "/giao-dich", label: "Giao dịch", icon: List },
  { href: "/ngan-sach", label: "Ngân sách", icon: Gauge },
  { href: "/muc-khac", label: "Mục khác", icon: Menu },
];
export const isActive = (path: string, href: string) => path === href || path.startsWith(`${href}/`);
