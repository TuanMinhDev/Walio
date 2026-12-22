import { z } from "zod";
import { isRealDate } from "@/lib/dates";
import { MAX_AMOUNT } from "@/lib/money";

const amount = z.number("Nhập số tiền").int("Số tiền phải là số nguyên").positive("Nhập số tiền").max(MAX_AMOUNT, "Số tiền quá lớn");
const date = z
  .string("Chọn ngày")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày chưa đúng")
  .refine((d) => isRealDate(d) && d >= "2000-01-01", "Ngày chưa đúng");
const note = z.string().trim().max(255, "Ghi chú tối đa 255 ký tự").default("");
/** Rỗng là chỉ ghi sổ nợ, không đổi số dư ví nào. */
const walletId = z.number().int().positive().nullable().default(null);

const fields = {
  person: z.string("Nhập tên người").trim().min(1, "Nhập tên người").max(80, "Tên tối đa 80 ký tự"),
  amount,
  startDate: date,
  dueDate: date.nullable().default(null),
  walletId,
  note,
};
const dueAfterStart = (d: { startDate: string; dueDate: string | null }) => !d.dueDate || d.dueDate >= d.startDate;
const DUE_ERROR = { message: "Ngày hẹn trả phải từ ngày vay trở đi", path: ["dueDate"] };

export const debtSchema = z.object({ direction: z.enum(["borrowed", "lent"], "Chọn loại khoản nợ"), ...fields }).refine(dueAfterStart, DUE_ERROR);
/** Không đổi được chiều của khoản nợ sau khi ghi: ghi nhầm thì xóa và ghi lại. */
export const debtUpdateSchema = z.object(fields).refine(dueAfterStart, DUE_ERROR);
export const debtPaymentSchema = z.object({ amount, date, walletId, note });

export type DebtInput = z.infer<typeof debtSchema>;
export type DebtUpdate = z.infer<typeof debtUpdateSchema>;
export type DebtPaymentInput = z.infer<typeof debtPaymentSchema>;
