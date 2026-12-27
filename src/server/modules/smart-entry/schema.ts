import { z } from "zod";
import { isRealDate } from "@/lib/dates";
import { MAX_AMOUNT } from "@/lib/money";
import { transactionSchema } from "../transactions/schema";
import { actionsAiSchema } from "./actions";

/** history: các lượt trước khi AI hỏi lại (câu đầu, câu hỏi, câu trả lời), để AI hiểu câu trả lời mới. */
export const voiceHistorySchema = z.array(z.object({ role: z.enum(["user", "ai"]), text: z.string().trim().min(1).max(500) })).max(12, "Trò chuyện quá dài, bạn nói lại từ đầu nhé").default([]);
export const voiceTextSchema = z.object({
  text: z.string("Nói hoặc gõ một câu").trim().min(1, "Nói hoặc gõ một câu").max(500, "Câu nói tối đa 500 ký tự"),
  history: voiceHistorySchema,
});

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày chưa đúng").refine((d) => isRealDate(d) && d >= "2000-01-01", "Ngày chưa đúng");

/**
 * Chia tiền hóa đơn: bạn trả cả hóa đơn bằng một ví, phần của mỗi người khác thành một khoản cho vay (họ nợ bạn)
 * từ cùng ví đó, ngày cho vay là ngày trên hóa đơn. Phần của bạn (nếu có) là giao dịch trong transactions.
 */
export const splitSchema = z
  .object({
    walletId: z.number("Chọn ví").int().positive("Chọn ví"),
    date: day,
    dueDate: day.nullable().default(null),
    people: z
      .array(z.object({
        person: z.string("Nhập tên người").trim().min(1, "Nhập tên người").max(80, "Tên tối đa 80 ký tự"),
        amount: z.number().int().positive("Phần của mỗi người phải lớn hơn 0").max(MAX_AMOUNT),
        note: z.string().trim().max(255).default(""),
      }))
      .min(1, "Thêm ít nhất một người cùng trả")
      .max(20, "Chia tối đa cho 20 người"),
  })
  .refine((s) => !s.dueDate || s.dueDate >= s.date, { message: "Ngày hẹn trả phải từ ngày trên hóa đơn trở đi", path: ["dueDate"] });

/** Lưu các bản nháp sau khi người dùng xem lại. keepImage: lưu kèm ảnh hóa đơn lên Cloudinary. split: chia tiền hóa đơn. */
export const saveSmartSchema = z
  .object({
    source: z.enum(["voice", "ocr"]),
    keepImage: z.boolean().default(false),
    transactions: z.array(transactionSchema).max(20, "Mỗi lần lưu tối đa 20 giao dịch"),
    split: splitSchema.nullable().default(null),
  })
  .refine((s) => s.transactions.length > 0 || s.split, { message: "Chưa có giao dịch nào để lưu", path: ["transactions"] })
  .refine((s) => !s.split || s.source === "ocr", { message: "Chỉ chia tiền được cho hóa đơn", path: ["split"] });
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

export const voiceAiSchema = actionsAiSchema.extend({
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
