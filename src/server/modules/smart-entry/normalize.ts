import { isIconName, suggestIcon } from "@/lib/category-icons";
import { isRealDate } from "@/lib/dates";
import { MAX_AMOUNT } from "@/lib/money";
import type { SmartDraft } from "@/lib/types";
import type { AiDraft } from "./schema";

export type DraftContext = {
  today: string;
  /** parentId có giá trị là danh mục phụ. */
  categories: { id: number; name: string; type: "income" | "expense"; parentId: number | null }[];
  /** Chỉ ví đang dùng, ví đầu tiên là ví mặc định. */
  wallets: { id: number; name: string }[];
};

const FALLBACK_CATEGORY = { expense: "Khác", income: "Thu khác" };

/** Ngày hợp lệ, không trước năm 2000, không sau hôm nay. */
export const isUsableDate = (date: string | null, today: string): date is string =>
  !!date && /^\d{4}-\d{2}-\d{2}$/.test(date) && isRealDate(date) && date >= "2000-01-01" && date <= today;

/**
 * Sửa bản nháp AI trả về cho khớp sổ của người dùng: số tiền nguyên dương, danh mục đúng loại,
 * ví có thật, ngày không ở tương lai. dateFixed cho biết đã phải thay ngày AI đọc.
 */
export function normalizeDraft(raw: AiDraft, ctx: DraftContext): { draft: SmartDraft; dateFixed: boolean } {
  const amount = Math.min(MAX_AMOUNT, Math.max(0, Math.round(raw.amount)));
  const ofType = ctx.categories.filter((c) => c.type === raw.type);
  const mains = ofType.filter((c) => c.parentId === null);
  const category =
    ofType.find((c) => c.id === raw.categoryId) ?? mains.find((c) => c.name === FALLBACK_CATEGORY[raw.type]) ?? mains[0] ?? ofType[0];
  // Câu nói hay hóa đơn không nhắc ví thì để trống cho người dùng chọn, không lặng lẽ lấy ví đầu. Chỉ có một ví thì lấy luôn ví đó.
  const wallet = ctx.wallets.find((w) => w.id === raw.walletId) ?? (ctx.wallets.length === 1 ? ctx.wallets[0] : undefined);
  const dateOk = isUsableDate(raw.date, ctx.today);
  const note = raw.note.trim().slice(0, 255);
  return {
    draft: {
      type: raw.type,
      amount,
      note,
      // Hình AI chọn; AI không chọn hoặc chọn tên lạ thì đoán theo ghi chú.
      icon: isIconName(raw.icon) ? raw.icon : suggestIcon(note),
      categoryId: category?.id ?? null,
      walletId: wallet?.id ?? null,
      date: dateOk ? raw.date! : ctx.today,
    },
    dateFixed: !dateOk,
  };
}
