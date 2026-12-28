import { todayIn } from "@/lib/dates";
import type { CurrentUser } from "@/lib/types";
import { askGemini } from "../ai/generate";
import { takeAiTurn } from "../ai/limit";
import { assertCan } from "../ai-plans/access";
import { withCredit } from "../ai-plans/credit";
import { getMonthReport, getOverview } from "../reports/service";
import { conversationText, ledgerSummary, systemPrompt } from "./prompt";
import { REPLY_SCHEMA, replySchema, type ChatMessage } from "./schema";

type Owner = Pick<CurrentUser, "id" | "timezone" | "plan">;

/**
 * Trả lời câu hỏi về tiền bạc dựa trên sổ của chính người hỏi. Không ghi gì vào sổ, không lưu cuộc trò chuyện.
 * Mỗi câu hỏi tính một lượt AI. Chỉ gói Pro và Max có Trợ lý.
 */
export async function chat(owner: Owner, messages: ChatMessage[]) {
  assertCan(owner.plan, "assistant");
  takeAiTurn(owner.id);
  return withCredit(owner, "assistant", () => answer(owner, messages));
}

async function answer(owner: Owner, messages: ChatMessage[]) {
  const today = todayIn(owner.timezone);
  const month = today.slice(0, 7);
  const [overview, report] = await Promise.all([getOverview(owner.id, month, today), getMonthReport(owner.id, month, today)]);
  const result = await askGemini({
    system: systemPrompt(ledgerSummary(overview, report)),
    parts: [{ text: conversationText(messages) }],
    schema: REPLY_SCHEMA,
    output: replySchema,
  });
  return { reply: result.reply, suggestions: result.suggestions.map((s) => s.trim()).filter(Boolean).slice(0, 3) };
}
