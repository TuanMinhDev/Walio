import { z } from "zod";
import { transactionSchema } from "../transactions/schema";

/** month: ảnh của một tháng để vẽ lịch. Không có month: recent ảnh mới nhất cho dải ảnh ở Tổng quan. */
export const photoQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Tháng chưa đúng").optional(),
  recent: z.coerce.number().int().min(1).max(30).default(12),
});

/** Ảnh món mua luôn thành một khoản thu hoặc chi, không gắn vào chuyển ví. */
export const momentSchema = transactionSchema.refine((t) => t.type !== "transfer", { message: "Ảnh chỉ gắn với khoản thu hoặc chi", path: ["type"] });

export type PhotoQuery = z.infer<typeof photoQuerySchema>;
export type MomentInput = z.infer<typeof momentSchema>;
