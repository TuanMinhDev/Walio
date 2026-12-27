import { api } from "@/lib/api";
import type { CategoryDto, SmartDraft } from "@/lib/types";

/** Bản nháp đang sửa trên màn, key để React giữ đúng ô khi xóa một dòng. */
export type EditDraft = SmartDraft & { key: string };

let seq = 0;
export const withKeys = (drafts: SmartDraft[]): EditDraft[] => drafts.map((d) => ({ ...d, key: `d${++seq}` }));

/** Tiền ra khỏi ví của một bản nháp: chi là dương, thu là âm (tiền vào). */
export const outflowOf = (d: SmartDraft) => ({ walletId: d.walletId, amount: d.type === "expense" ? d.amount : -d.amount });

/** Chỗ còn thiếu của một bản nháp, null là lưu được. */
export function draftProblem(d: SmartDraft) {
  if (!d.amount) return "Nhập số tiền";
  if (!d.categoryId) return "Chọn danh mục";
  if (!d.walletId) return "Chọn ví";
  return null;
}

/** Đổi chi sang thu hay ngược lại thì danh mục cũ không còn hợp, chọn danh mục chính "Khác" của loại mới. */
export function fallbackCategory(categories: CategoryDto[], type: SmartDraft["type"]) {
  const mains = categories.filter((c) => c.type === type && c.parentId === null);
  return (mains.find((c) => c.name === (type === "income" ? "Thu khác" : "Khác")) ?? mains[0])?.id ?? null;
}

/** Chia tiền hóa đơn: bạn trả cả hóa đơn bằng walletId, phần của mỗi người khác thành khoản họ nợ bạn. */
export type SplitSave = { walletId: number; date: string; dueDate: string | null; people: { person: string; amount: number; note: string }[] };

export function saveDrafts(source: "voice" | "ocr", drafts: SmartDraft[], image?: { blob: Blob; keep: boolean }, split?: SplitSave) {
  const form = new FormData();
  const transactions = drafts.map(({ type, amount, note, categoryId, walletId, date, icon }) => ({ type, amount, note, categoryId, walletId, date, icon }));
  form.set("data", JSON.stringify({ source, keepImage: image?.keep ?? false, transactions, split: split ?? null }));
  if (image?.keep) form.set("image", image.blob, "hoa-don.jpg");
  return api.upload<{ count: number; ids: number[]; debtIds: number[] }>("/smart/save", form);
}
