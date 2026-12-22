import { Database, Images, KeyRound, type LucideIcon } from "lucide-react";
import type { StoreMap, StoreMapAccount, StoreNode } from "@/lib/types";

/** Ba loại kho trên sơ đồ. Màu đường nối đã kiểm cho người mù màu; mỗi loại còn có nhóm và biểu tượng riêng nên không chỉ dựa vào màu. */
export type Kind = "db" | "images" | "ai";
export const KINDS: Record<Kind, { title: string; short: string; color: string; icon: LucideIcon }> = {
  db: { title: "Kho dữ liệu", short: "DB", color: "#2a78d6", icon: Database },
  images: { title: "Kho ảnh", short: "Ảnh", color: "#c2571a", icon: Images },
  ai: { title: "Kho khóa AI", short: "Khóa AI", color: "#1f8a5b", icon: KeyRound },
};
export const KIND_ORDER: Kind[] = ["db", "images", "ai"];

export const nodesOf = (map: StoreMap, kind: Kind): StoreNode[] => (kind === "db" ? map.databases : kind === "images" ? map.images : map.keyGroups);
export const usersOf = (map: StoreMap, kind: Kind, nodeId: string): StoreMapAccount[] => map.accounts.filter((a) => a[kind] === nodeId);
export const countText = (n: number) => (n ? `${n} tài khoản` : "Chưa ai dùng");
