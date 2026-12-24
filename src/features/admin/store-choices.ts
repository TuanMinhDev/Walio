import type { ImageMoveSummary, MoveSummary, StoreMap, StoreMapAccount, StoreNode } from "@/lib/types";
import { nodesOf, targetsOf, usersOf } from "./store-map/kinds";

/** Kho DB hoặc kho ảnh, loại kho mà một người dùng có thể chuyển qua lại. */
export type MoveKind = "db" | "images";
/** Nơi đang dùng một kho: máy chủ lấy link và khóa của nơi này, trình duyệt không thấy mật khẩu. */
export type StoreRef = { kind: "user" | "pending"; id: number };

/** Một lựa chọn trong ô "Chuyển sang": một kho có sẵn trên sơ đồ. body là thứ gửi lên máy chủ khi chọn nó. */
export type StoreChoice = {
  node: StoreNode;
  /** Dòng phụ: tên database hay cloud name, kho chung thì ghi chung. */
  sub: string;
  /** Những người khác đang dùng kho này (không tính chính người đang chuyển). */
  others: StoreMapAccount[];
  current: boolean;
  body: object;
};

export const refOf = (account: StoreMapAccount): StoreRef =>
  account.userId ? { kind: "user", id: account.userId } : { kind: "pending", id: Number(account.id.split(":")[1]) };

/** Tên database thôi, bỏ máy chủ dài dòng. DB 2, DB 3 đã khác nhau nên không sợ nhầm. */
export const shortDb = (label: string) => label.split("/").pop() || label;
export const subOf = (node: StoreNode, kind: MoveKind) =>
  node.shared ? (kind === "db" ? "DB chung" : `${node.label} (chung)`) : kind === "db" ? shortDb(node.label) : node.label;

/** Các kho người này có thể chuyển sang, theo thứ tự trên sơ đồ. Kho ảnh chung chưa cài thì không có. */
export function storeChoices(map: StoreMap, kind: MoveKind, userId: number): StoreChoice[] {
  return nodesOf(map, kind)
    // DB còn trống trong kho tự cấp để dành cho người đăng ký mới, không chọn làm chỗ chuyển tới.
    .filter((node) => !node.missing && !node.free)
    .map((node) => {
      const users = usersOf(map, kind, node.id);
      const others = users.filter((u) => u.userId !== userId);
      const current = users.some((u) => u.userId === userId);
      const shared = kind === "db" ? { dbUrl: "" } : { shared: true };
      return { node, sub: subOf(node, kind), others, current, body: node.shared || !others[0] ? shared : { sameAs: refOf(others[0]) } };
    });
}

/** Kho một người đang dùng trong loại này. */
export const currentNode = (map: StoreMap, kind: MoveKind, account: StoreMapAccount) => nodesOf(map, kind).find((n) => n.id === targetsOf(account, kind)[0]);

export const choiceText = (c: StoreChoice) =>
  `${c.node.name} · ${c.sub}${c.current ? " (đang dùng)" : c.others.length ? ` · ${c.others.length} người` : " · chưa ai dùng"}`;
export const othersText = (c: StoreChoice) =>
  c.others.length ? `Đang có: ${c.others.map((u) => u.name).join(", ")}. Sổ và ảnh của mỗi người vẫn tách riêng.` : "Chưa ai dùng kho này.";

export const movedText = (m: MoveSummary | null, recycled = false) =>
  (m ? `Đã chuyển ${m.wallets} ví, ${m.transactions} giao dịch, ${m.budgets} ngân sách, ${m.categories} danh mục riêng, ${m.debts} khoản nợ.` : "Bắt đầu sổ mới, dữ liệu cũ để nguyên ở chỗ cũ.") +
  (recycled ? " DB cũ không còn ai dùng nên đã được xóa sạch và trả về kho tự cấp." : "");
/** Chuyển người này đi thì DB riêng cũ không còn ai: báo trước là app sẽ dọn DB đó. */
export const emptiesText = (name: string) =>
  `Sau khi chuyển, ${name} không còn ai dùng. Nếu trong đó không còn dữ liệu nào, app xóa sạch ${name} rồi trả về kho tự cấp để người đăng ký sau nhận.`;
export const imagesText = (r: ImageMoveSummary) =>
  `Đã chép ${r.moved} ảnh sang chỗ mới.${r.leftBehind ? ` ${r.leftBehind} ảnh cũ chưa xóa được ở Cloudinary cũ (không có khóa của nó), bạn tự xóa nếu cần.` : ""}`;
