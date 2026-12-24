import { api } from "@/lib/api";
import type { CategoryDto, SmartDraft } from "@/lib/types";

/** Bản nháp đang sửa trên màn, key để React giữ đúng ô khi xóa một dòng. */
export type EditDraft = SmartDraft & { key: string };

let seq = 0;
export const withKeys = (drafts: SmartDraft[]): EditDraft[] => drafts.map((d) => ({ ...d, key: `d${++seq}` }));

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

export function saveDrafts(source: "voice" | "ocr", drafts: SmartDraft[], image?: { blob: Blob; keep: boolean }) {
  const form = new FormData();
  const transactions = drafts.map(({ type, amount, note, categoryId, walletId, date, icon }) => ({ type, amount, note, categoryId, walletId, date, icon }));
  form.set("data", JSON.stringify({ source, keepImage: image?.keep ?? false, transactions }));
  if (image?.keep) form.set("image", image.blob, "hoa-don.jpg");
  return api.upload<{ count: number }>("/smart/save", form);
}
