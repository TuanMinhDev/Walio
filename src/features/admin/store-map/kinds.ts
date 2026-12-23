import { Database, Images, KeyRound, type LucideIcon } from "lucide-react";
import type { KeyNode, StoreMap, StoreMapAccount, StoreNode } from "@/lib/types";

/** Ba loại kho trên sơ đồ. Màu đường nối đã kiểm cho người mù màu; mỗi loại còn có nhóm và biểu tượng riêng nên không chỉ dựa vào màu. */
export type Kind = "db" | "images" | "ai";
export const KINDS: Record<Kind, { title: string; color: string; icon: LucideIcon }> = {
  db: { title: "Kho DB", color: "#2a78d6", icon: Database },
  images: { title: "Kho ảnh", color: "#c2571a", icon: Images },
  ai: { title: "Kho key", color: "#1f8a5b", icon: KeyRound },
};
export const KIND_ORDER: Kind[] = ["db", "images", "ai"];

export const nodesOf = (map: StoreMap, kind: Kind): StoreNode[] => (kind === "db" ? map.databases : kind === "images" ? map.images : map.keys);
/** Id các kho một tài khoản đang dùng trong một loại: một DB, một kho ảnh, có thể nhiều key. */
export const targetsOf = (account: StoreMapAccount, kind: Kind) => (kind === "ai" ? account.ai : [account[kind]]);
export const usersOf = (map: StoreMap, kind: Kind, nodeId: string) => map.accounts.filter((a) => targetsOf(a, kind).includes(nodeId));
export const countText = (n: number) => (n ? `${n} tài khoản` : "Chưa ai dùng");
/** Dòng phụ của một kho: tên thật để nhận ra. Key thì kèm bốn ký tự cuối. */
export const detailOf = (node: StoreNode, kind: Kind) => (kind === "ai" ? `${node.label} ${(node as KeyNode).hint}` : node.label);
