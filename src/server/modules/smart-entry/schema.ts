import { z } from "zod";
import { transactionSchema } from "../transactions/schema";

export const voiceTextSchema = z.object({ text: z.string("Nói hoặc gõ một câu").trim().min(2, "Nói hoặc gõ một câu").max(500, "Câu nói tối đa 500 ký tự") });

/** Lưu các bản nháp sau khi người dùng xem lại. keepImage: lưu kèm ảnh hóa đơn lên Cloudinary. */
export const saveSmartSchema = z.object({
  source: z.enum(["voice", "ocr"]),
  keepImage: z.boolean().default(false),
  transactions: z.array(transactionSchema).min(1, "Chưa có giao dịch nào để lưu").max(20, "Mỗi lần lưu tối đa 20 giao dịch"),
});
export type SaveSmartInput = z.infer<typeof saveSmartSchema>;

/* Kết quả AI trả về. Trường hỏng thì lấy giá trị an toàn, vì người dùng còn xem lại trước khi lưu. */
const id = z.number().int().nullable().catch(null);
const money = z.number().catch(0);
export const aiDraftSchema = z.object({
  type: z.enum(["expense", "income"]).catch("expense"),
  amount: money,
  note: z.string().catch(""),
  categoryId: id,
  walletId: id,
  date: z.string().nullable().catch(null),
  icon: z.string().nullable().catch(null),
});
export type AiDraft = z.infer<typeof aiDraftSchema>;

export const voiceAiSchema = z.object({
  transcript: z.string().catch(""),
  transactions: z.array(aiDraftSchema).max(20).catch([]),
});

export const receiptAiSchema = z.object({
  isReceipt: z.boolean().catch(true),
  merchant: z.string().catch(""),
  note: z.string().catch(""),
  total: z.number().nullable().catch(null),
  totalUnsure: z.boolean().catch(false),
  date: z.string().nullable().catch(null),
  dateUnsure: z.boolean().catch(false),
  categoryId: id,
  icon: z.string().nullable().catch(null),
  items: z.array(z.object({ name: z.string().catch(""), amount: z.number().nullable().catch(null) })).max(80).catch([]),
});
export type ReceiptAi = z.infer<typeof receiptAiSchema>;
