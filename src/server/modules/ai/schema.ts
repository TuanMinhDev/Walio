import { z } from "zod";

export const addKeySchema = z.object({
  label: z.string().trim().max(60, "Tên tối đa 60 ký tự").default(""),
  key: z.string("Dán khóa Gemini").trim().min(20, "Khóa Gemini chưa đúng").max(200, "Khóa Gemini chưa đúng").regex(/^\S+$/, "Khóa không có khoảng trắng"),
});
export const updateKeySchema = z.object({
  label: z.string().trim().min(1, "Nhập tên").max(60).optional(),
  isActive: z.boolean().optional(),
  /** Bỏ trạng thái hết lượt hoặc khóa sai để thử lại ngay. */
  reset: z.literal(true).optional(),
});
export const modelSchema = z.object({ model: z.string().trim().min(1, "Chọn model").max(100).regex(/^[a-z0-9.\-]+$/i, "Tên model chưa đúng") });

export type AddKeyInput = z.infer<typeof addKeySchema>;
export type UpdateKeyInput = z.infer<typeof updateKeySchema>;
