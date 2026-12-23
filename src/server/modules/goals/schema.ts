import { z } from "zod";
import { isRealDate } from "@/lib/dates";
import { GOAL_ICONS } from "@/lib/goals";
import { MAX_AMOUNT } from "@/lib/money";

const amount = z.number("Nhập số tiền").int("Số tiền phải là số nguyên").positive("Nhập số tiền").max(MAX_AMOUNT, "Số tiền quá lớn");
const date = z
  .string("Chọn ngày")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày chưa đúng")
  .refine((d) => isRealDate(d) && d >= "2000-01-01", "Ngày chưa đúng");
const note = z.string().trim().max(255, "Ghi chú tối đa 255 ký tự").default("");
const id = (message: string) => z.number(message).int().positive(message);

const fields = {
  name: z.string("Nhập tên món").trim().min(1, "Nhập tên món").max(60, "Tên tối đa 60 ký tự"),
  icon: z.enum(GOAL_ICONS, "Chọn hình cho mục tiêu"),
  target: amount,
  /** Số đã để dành từ trước, coi như đã nằm sẵn trong ví giữ tiền. */
  start: z.number("Nhập số tiền").int("Số tiền phải là số nguyên").min(0, "Số tiền không được âm").max(MAX_AMOUNT, "Số tiền quá lớn").default(0),
  deadline: date.nullable().default(null),
  note,
};
const startBelowTarget = (g: { start: number; target: number }) => g.start < g.target;
const START_ERROR = { message: "Số đã có phải nhỏ hơn số tiền cần", path: ["start"] };

/** walletId rỗng: tạo một ví Tiết kiệm mới để giữ tiền cho mục tiêu. */
export const goalSchema = z.object({ ...fields, walletId: z.number().int().positive().nullable().default(null) }).refine(startBelowTarget, START_ERROR);
export const goalUpdateSchema = z.object({ ...fields, walletId: id("Chọn ví giữ tiền") }).refine(startBelowTarget, START_ERROR);

/** walletId: ví lấy tiền (góp), ví nhận tiền (rút) hoặc ví trả tiền (mua). */
export const goalEntrySchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("deposit"), amount, date, note, walletId: id("Chọn ví lấy tiền") }),
  z.object({ kind: z.literal("withdraw"), amount, date, note, walletId: id("Chọn ví nhận tiền") }),
  z.object({ kind: z.literal("purchase"), amount, date, note, walletId: id("Chọn ví trả tiền"), categoryId: id("Chọn danh mục") }),
], { error: "Chọn góp, rút hoặc đã mua" });

export type GoalInput = z.infer<typeof goalSchema>;
export type GoalUpdate = z.infer<typeof goalUpdateSchema>;
export type GoalEntryInput = z.infer<typeof goalEntrySchema>;
