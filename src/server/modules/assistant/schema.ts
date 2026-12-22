import { z } from "zod";

const message = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().trim().min(1, "Tin nhắn đang trống").max(2000, "Tin nhắn quá dài, bạn viết ngắn lại nhé"),
});

/** Cả cuộc trò chuyện tới giờ, tin cuối là câu người dùng vừa hỏi. Chỉ giữ 20 tin gần nhất. */
export const chatSchema = z.object({
  messages: z.array(message).min(1, "Bạn chưa hỏi gì").max(20, "Cuộc trò chuyện dài quá, bạn bấm Trò chuyện mới nhé")
    .refine((list) => list[list.length - 1]?.role === "user", "Tin cuối phải là câu hỏi của bạn"),
});
export type ChatMessage = z.infer<typeof message>;

/** Khuôn Gemini phải trả, và bản kiểm bằng zod. */
export const REPLY_SCHEMA = {
  type: "OBJECT",
  properties: { reply: { type: "STRING" }, suggestions: { type: "ARRAY", items: { type: "STRING" } } },
  required: ["reply", "suggestions"],
};
export const replySchema = z.object({ reply: z.string().trim().min(1), suggestions: z.array(z.string()).default([]) });
