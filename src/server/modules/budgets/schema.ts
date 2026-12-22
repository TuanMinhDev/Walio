import { z } from "zod";
import { MAX_AMOUNT } from "@/lib/money";

export const monthSchema = z.string("Chọn tháng").regex(/^20\d{2}-(0[1-9]|1[0-2])$/, "Tháng chưa đúng");
export const monthQuerySchema = z.object({ month: monthSchema.optional() });

const limit = z.number().int().positive("Hạn mức phải lớn hơn 0").max(MAX_AMOUNT, "Số tiền quá lớn").nullable();
export const budgetSchema = z.object({
  month: monthSchema,
  /** Rỗng: ngân sách tháng là tổng các danh mục. */
  total: limit,
  items: z
    .array(z.object({ categoryId: z.number().int().positive(), limit }))
    .max(200)
    .refine((items) => new Set(items.map((i) => i.categoryId)).size === items.length, "Danh mục bị lặp"),
});
export const copyBudgetSchema = z.object({ month: monthSchema });

export type BudgetInput = z.infer<typeof budgetSchema>;
