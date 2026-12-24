import { formatDate, todayIn } from "@/lib/dates";
import type { CurrentUser, ReceiptResult, SmartStatus, VoiceResult } from "@/lib/types";
import { AppError } from "@/server/http/errors";
import { currentLedger } from "@/server/ledger/context";
import { aiUnavailableReason, askGemini } from "../ai/generate";
import { takeAiTurn } from "../ai/limit";
import { categoryRepo } from "../categories/repo";
import { cloudForCurrent, uploadReceipt } from "../cloudinary/service";
import { createTransactions } from "../transactions/service";
import { walletRepo } from "../wallets/repo";
import { toInlineData } from "./files";
import { normalizeDraft, type DraftContext } from "./normalize";
import { RECEIPT_SCHEMA, receiptPrompt, VOICE_SCHEMA, voicePrompt } from "./prompts";
import { receiptAiSchema, voiceAiSchema, type SaveSmartInput } from "./schema";

type Owner = Pick<CurrentUser, "id" | "timezone">;

export async function smartStatus(): Promise<SmartStatus & { ownStore: boolean }> {
  const [reason, cloud] = await Promise.all([aiUnavailableReason(), cloudForCurrent()]);
  return { ai: reason === null, aiMessage: reason, images: cloud !== null, ownStore: currentLedger().storeId !== null };
}

async function draftContext(owner: Owner): Promise<DraftContext> {
  const [categories, wallets] = await Promise.all([categoryRepo.list(owner.id), walletRepo.list(owner.id)]);
  return {
    today: todayIn(owner.timezone),
    categories: categories.map((c) => ({ id: c.id, name: c.name, type: c.type, parentId: c.parentId })),
    wallets: wallets.filter((w) => !w.isArchived).map((w) => ({ id: w.id, name: w.name })),
  };
}

/** Câu nói (chữ do trình duyệt nghe ra, hoặc đoạn ghi âm) thành các bản nháp giao dịch. Chưa lưu gì. */
export async function readVoice(owner: Owner, input: { text: string } | { audio: Blob }): Promise<VoiceResult> {
  takeAiTurn(owner.id);
  const ctx = await draftContext(owner);
  const parts =
    "text" in input
      ? [{ text: `Câu người dùng nói: "${input.text}"` }]
      : [{ text: "Đây là đoạn ghi âm câu người dùng nói:" }, { inline_data: await toInlineData(input.audio) }];
  const result = await askGemini({ system: voicePrompt(ctx), parts, schema: VOICE_SCHEMA, output: voiceAiSchema });
  const drafts = result.transactions.map((raw) => normalizeDraft(raw, ctx).draft).filter((d) => d.amount > 0 || d.note);
  return { transcript: "text" in input ? input.text : result.transcript.trim(), drafts };
}

/** Ảnh hóa đơn thành một bản nháp khoản chi, kèm các dòng hàng và những chỗ cần người dùng kiểm lại. */
export async function readReceipt(owner: Owner, image: Blob): Promise<ReceiptResult> {
  takeAiTurn(owner.id);
  const ctx = await draftContext(owner);
  const result = await askGemini({
    system: receiptPrompt(ctx),
    parts: [{ text: "Ảnh hóa đơn:" }, { inline_data: await toInlineData(image) }],
    schema: RECEIPT_SCHEMA,
    output: receiptAiSchema,
  });
  if (!result.isReceipt) throw new AppError(422, "Ảnh này không giống hóa đơn. Bạn chụp lại rõ cả tờ hóa đơn nhé.");
  const { draft, dateFixed } = normalizeDraft(
    { type: "expense", amount: result.total ?? 0, note: result.note || result.merchant, categoryId: result.categoryId, walletId: null, date: result.date, icon: result.icon },
    ctx,
  );
  const warnings: string[] = [];
  if (!draft.amount) warnings.push("Chưa đọc được tổng tiền, bạn nhập giúp nhé.");
  else if (result.totalUnsure) warnings.push("Tổng tiền chưa đọc chắc, bạn kiểm lại với hóa đơn.");
  if (result.date && result.date > ctx.today && !result.dateUnsure) warnings.push(`Ngày trên hóa đơn (${formatDate(result.date)}) sau hôm nay, đang để hôm nay.`);
  else if (dateFixed || result.dateUnsure) warnings.push("Ngày mua bị mờ hoặc không có, đang để hôm nay. Bạn chọn lại giúp, ứng dụng không tự đoán.");
  const items = result.items
    .map((i) => ({ name: i.name.trim(), amount: i.amount === null ? null : Math.max(0, Math.round(i.amount)) }))
    .filter((i) => i.name);
  return { draft, merchant: result.merchant.trim(), items, warnings };
}

/** Lưu sau khi người dùng xác nhận. Lưu kèm ảnh thì tải ảnh lên trước, ảnh lỗi thì không ghi gì. */
export async function saveSmart(owner: Owner, input: SaveSmartInput, image: Blob | null) {
  const withImage = input.source === "ocr" && input.keepImage && image;
  const saved = await createTransactions(owner, input.transactions, async () => ({
    source: input.source,
    attachmentUrl: withImage ? await uploadReceipt(owner.id, image) : null,
  }));
  return { count: saved.length };
}
