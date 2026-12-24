import type { ImageMoveSummary, MoveSummary, StoreMap, StoreMapAccount, StoreNode } from "@/lib/types";
import { nodesOf, targetsOf, usersOf } from "./store-map/kinds";

/** Kho DB hoặc kho ảnh, loại kho mà một người dùng có thể chuyển qua lại. */
export type MoveKind = "db" | "images";
/**
 * Một kho có sẵn, gửi lên máy chủ thay cho link hay khóa: nơi đang dùng kho đó (user, pending), một DB còn trống
 * trong kho tự cấp (pool), hoặc một kho ảnh chưa ai dùng (image). Máy chủ tự lấy link và khóa, trình duyệt không thấy mật khẩu.
 */
export type StoreRef = { kind: "user" | "pending" | "pool" | "image"; id: number };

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
/** Kho chưa ai dùng: DB còn trống trong kho tự cấp hoặc kho ảnh đã nhập ở trang Kho ảnh. */
const freeRef = (node: StoreNode): StoreRef | null => (node.poolId ? { kind: "pool", id: node.poolId } : node.imageId ? { kind: "image", id: node.imageId } : null);
/** Cách chỉ tới một kho trên sơ đồ: null là kho chung; kho riêng thì qua người đang dùng nó, chưa ai dùng thì qua dòng trong kho. */
export function pickRef(map: StoreMap, kind: MoveKind, node: StoreNode, except?: number): StoreRef | null {
  if (node.shared) return null;
  const user = usersOf(map, kind, node.id).find((u) => except === undefined || u.userId !== except);
  return user ? refOf(user) : freeRef(node);
}
/** Chữ ngắn cho kho chưa ai dùng. */
export const freeText = (node: StoreNode) => (node.poolId ? "còn trống" : "chưa ai dùng");

/** Tên database thôi, bỏ máy chủ dài dòng. DB 2, DB 3 đã khác nhau nên không sợ nhầm. */
export const shortDb = (label: string) => label.split("/").pop() || label;
export const subOf = (node: StoreNode, kind: MoveKind) =>
  node.shared ? (kind === "db" ? "DB chung" : `${node.label} (chung)`) : kind === "db" ? shortDb(node.label) : node.label;

/**
 * Các kho người này có thể chuyển sang, theo thứ tự trên sơ đồ: kho chung, kho riêng đang có người, rồi kho chưa ai dùng
 * (DB còn trống trong kho tự cấp, kho ảnh mới nhập). Kho ảnh chung chưa cài thì không có.
 */
export function storeChoices(map: StoreMap, kind: MoveKind, userId: number): StoreChoice[] {
  return nodesOf(map, kind)
    .filter((node) => !node.missing)
    .map((node) => {
      const users = usersOf(map, kind, node.id);
      const others = users.filter((u) => u.userId !== userId);
      const current = users.some((u) => u.userId === userId);
      const ref = pickRef(map, kind, node, userId);
      const body = ref ? { sameAs: ref } : kind === "db" ? { dbUrl: "" } : { shared: true };
      return { node, sub: subOf(node, kind), others, current, body };
    });
}

/** Kho một người đang dùng trong loại này. */
export const currentNode = (map: StoreMap, kind: MoveKind, account: StoreMapAccount) => nodesOf(map, kind).find((n) => n.id === targetsOf(account, kind)[0]);

export const choiceText = (c: StoreChoice) =>
  `${c.node.name} · ${c.sub}${c.current ? " (đang dùng)" : c.others.length ? ` · ${c.others.length} người` : ` · ${freeText(c.node)}`}`;
export const othersText = (c: StoreChoice) =>
  c.others.length ? `Đang có: ${c.others.map((u) => u.name).join(", ")}. Sổ và ảnh của mỗi người vẫn tách riêng.`
    : c.node.poolId ? "DB còn trống trong kho tự cấp. Chọn cho người này thì DB đó thuộc về họ, không cấp cho người mới nữa."
    : "Kho ảnh chưa ai dùng. Chọn cho người này thì không cấp cho người mới nữa.";

export const movedText = (m: MoveSummary | null, recycled = false) =>
  (m ? `Đã chuyển ${m.wallets} ví, ${m.transactions} giao dịch, ${m.budgets} ngân sách, ${m.categories} danh mục riêng, ${m.debts} khoản nợ.` : "Bắt đầu sổ mới, dữ liệu cũ để nguyên ở chỗ cũ.") +
  (recycled ? " DB cũ không còn ai dùng nên đã được xóa sạch và trả về kho tự cấp." : "");
/** Chuyển người này đi thì DB riêng cũ không còn ai: báo trước là app sẽ dọn DB đó. */
export const emptiesText = (name: string) =>
  `Sau khi chuyển, ${name} không còn ai dùng. Nếu trong đó không còn dữ liệu nào, app xóa sạch ${name} rồi trả về kho tự cấp để người đăng ký sau nhận.`;
export const imagesText = (r: ImageMoveSummary) =>
  `Đã chép ${r.moved} ảnh sang chỗ mới.${r.leftBehind ? ` ${r.leftBehind} ảnh cũ chưa xóa được ở Cloudinary cũ (không có khóa của nó), bạn tự xóa nếu cần.` : ""}`;
