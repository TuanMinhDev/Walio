import { z } from "zod";
import { CATEGORY_ICONS } from "@/lib/category-icons";
import { isRealDate } from "@/lib/dates";
import { MAX_AMOUNT } from "@/lib/money";

const id = z.number().int().positive();
const amount = z.number("Nhập số tiền").int("Số tiền phải là số nguyên").positive("Nhập số tiền").max(MAX_AMOUNT, "Số tiền quá lớn");
const date = z
  .string("Chọn ngày")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày chưa đúng")
  .refine((d) => isRealDate(d) && d >= "2000-01-01", "Ngày chưa đúng");
const note = z.string().trim().max(255, "Ghi chú tối đa 255 ký tự").default("");
const walletId = z.number("Chọn ví").int().positive("Chọn ví");
/** Hình riêng của khoản thu chi. Rỗng là dùng hình của danh mục. */
const icon = z.enum(CATEGORY_ICONS, "Hình không hợp lệ").nullish();

/** Thu và chi cần danh mục, có thể kèm hình riêng. Chuyển ví cần ví đích, không có danh mục. */
export const transactionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("income"), amount, date, note, walletId, categoryId: z.number("Chọn danh mục").int().positive(), icon }),
  z.object({ type: z.literal("expense"), amount, date, note, walletId, categoryId: z.number("Chọn danh mục").int().positive(), icon }),
  z
    .object({ type: z.literal("transfer"), amount, date, note, walletId, toWalletId: z.number("Chọn ví nhận").int().positive() })
    .refine((t) => t.walletId !== t.toWalletId, { message: "Hai ví phải khác nhau", path: ["toWalletId"] }),
], { error: "Chọn loại giao dịch" });

const optionalId = z.preprocess((v) => (v === "" || v === undefined ? undefined : Number(v)), id.optional());
const optionalDate = z.preprocess((v) => (v === "" ? undefined : v), date.optional());
export const transactionQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Tháng chưa đúng").optional(),
  /** Khoảng ngày, tính cả hai đầu. Có thể chỉ đặt một đầu. Dùng cùng month thì lấy phần giao nhau. */
  from: optionalDate,
  to: optionalDate,
  type: z.enum(["income", "expense", "transfer"]).optional(),
  categoryId: optionalId,
  walletId: optionalId,
  q: z.string().trim().max(100).optional(),
  cursor: optionalId,
  limit: z.coerce.number().int().min(1).max(100).default(40),
});

export type TransactionInput = z.infer<typeof transactionSchema>;
export type TransactionQuery = z.infer<typeof transactionQuerySchema>;
