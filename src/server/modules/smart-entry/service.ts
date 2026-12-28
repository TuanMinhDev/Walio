import { formatDate, fromDbDate, todayIn } from "@/lib/dates";
import type { CurrentUser, ReceiptResult, SmartStatus, VoiceResult, VoiceTurn } from "@/lib/types";
import { AppError, badRequest } from "@/server/http/errors";
import { currentLedger, ledger } from "@/server/ledger/context";
import { aiUnavailableReason, askGemini } from "../ai/generate";
import { takeAiTurn } from "../ai/limit";
import { canUse, lockMessage } from "@/lib/plans";
import { assertCan, assertPhotoRoom, NEEDS_PRO } from "../ai-plans/access";
import { creditBrief, withCredit } from "../ai-plans/credit";
import { categoryRepo } from "../categories/repo";
import { cloudForCurrent, uploadReceipt } from "../cloudinary/service";
import { debtRepo } from "../debts/repo";
import { listDebts } from "../debts/service";
import { listGoals } from "../goals/service";
import { transactionQuerySchema } from "../transactions/schema";
import { transactionRepo } from "../transactions/repo";
import { assertTransactionValid } from "../transactions/service";
import { walletRepo } from "../wallets/repo";
import { askOf, historyText, normalizeActions, type ActionContext } from "./actions";
import { toInlineData } from "./files";
import { normalizeDraft, type DraftContext } from "./normalize";
import { RECEIPT_SCHEMA, receiptPrompt, VOICE_SCHEMA, voicePrompt } from "./prompts";
import { receiptAiSchema, voiceAiSchema, type SaveSmartInput } from "./schema";

type Owner = Pick<CurrentUser, "id" | "timezone" | "plan">;

export async function smartStatus(owner: Owner): Promise<SmartStatus & { ownStore: boolean }> {
  const [reason, cloud, credit] = await Promise.all([aiUnavailableReason(), cloudForCurrent(), creditBrief(owner)]);
  return { ai: reason === null, aiMessage: reason, images: cloud !== null, ownStore: currentLedger().storeId !== null, credit };
}

async function draftContext(owner: Owner): Promise<DraftContext> {
  const [categories, wallets] = await Promise.all([categoryRepo.list(owner.id), walletRepo.list(owner.id)]);
  return {
    today: todayIn(owner.timezone),
    categories: categories.map((c) => ({ id: c.id, name: c.name, type: c.type, parentId: c.parentId })),
    wallets: wallets.filter((w) => !w.isArchived).map((w) => ({ id: w.id, name: w.name })),
  };
}

/** Ngữ cảnh cho câu nói điều khiển: loại ví, mục tiêu đang góp, khoản nợ đang mở, 30 khoản thu chi gần đây để sửa. */
async function actionContext(owner: Owner): Promise<ActionContext> {
  const [base, wallets, goals, debts, rows] = await Promise.all([
    draftContext(owner),
    walletRepo.list(owner.id),
    listGoals(owner),
    listDebts(owner),
    transactionRepo.page(owner.id, transactionQuerySchema.parse({ limit: 40 })),
  ]);
  return {
    ...base,
    walletTypes: new Map(wallets.map((w) => [w.id, w.type])),
    goals: goals.items.filter((g) => !g.purchase).map((g) => ({ id: g.id, name: g.name, saved: g.saved, target: g.target })),
    debts: debts.items.filter((d) => !d.isSettled).map((d) => ({ id: d.id, person: d.person, direction: d.direction, remaining: d.remaining })),
    recent: rows.flatMap((r) => (r.type === "transfer" || !r.category ? [] : [{
      id: r.id, type: r.type, amount: Number(r.amount), note: r.note, categoryId: r.category.id, walletId: r.wallet.id, date: fromDbDate(r.transactionDate), icon: r.icon,
    }])).slice(0, 30),
  };
}

/**
 * Câu nói (chữ do trình duyệt nghe ra, hoặc đoạn ghi âm) thành các bản nháp giao dịch và các việc khác (tạo ví, chuyển tiền,
 * mục tiêu, khoản nợ, sửa khoản đã ghi). Chưa làm gì: người dùng xem lại rồi bấm Làm. AI chưa rõ thì trả câu hỏi lại (ask),
 * lượt sau gửi kèm history để AI hiểu câu trả lời. Mỗi lần gửi (kể cả câu trả lời khi AI hỏi lại) tính một lượt AI.
 * Gói Plus chỉ nói để ghi thu chi: lệnh điều khiển bị bỏ ra kèm lời báo, câu chỉ có lệnh điều khiển thì báo nâng gói và không trừ lượt.
 */
export async function readVoice(owner: Owner, input: ({ text: string } | { audio: Blob }) & { history?: VoiceTurn[] }): Promise<VoiceResult> {
  takeAiTurn(owner.id);
  return withCredit(owner, "voice", () => understand(owner, input));
}

async function understand(owner: Owner, input: ({ text: string } | { audio: Blob }) & { history?: VoiceTurn[] }): Promise<VoiceResult> {
  const ctx = await actionContext(owner);
  const before = historyText(input.history ?? []);
  const lead = before ? "Câu trả lời mới của người dùng" : "Câu người dùng nói";
  const parts =
    "text" in input
      ? [{ text: `${before}${lead}: "${input.text}"` }]
      : [{ text: `${before}${lead} nằm trong đoạn ghi âm này:` }, { inline_data: await toInlineData(input.audio) }];
  const result = await askGemini({ system: voicePrompt(ctx), parts, schema: VOICE_SCHEMA, output: voiceAiSchema });
  const ask = askOf(result);
  const transcript = "text" in input ? input.text : result.transcript.trim();
  if (ask) return { transcript, drafts: [], actions: [], ask };
  const drafts = result.transactions.map((raw) => normalizeDraft(raw, ctx).draft).filter((d) => d.amount > 0 || d.note);
  const actions = normalizeActions(result, ctx);
  if (actions.length && !canUse(owner.plan, "voiceActions")) {
    if (!drafts.length) throw new AppError(NEEDS_PRO, lockMessage("voiceActions"));
    return { transcript, drafts, actions: [], ask: null, notice: `Chỉ ghi phần thu chi. ${lockMessage("voiceActions")}` };
  }
  return { transcript, drafts, actions, ask: null };
}

/** Ảnh hóa đơn thành một bản nháp khoản chi, kèm các dòng hàng và những chỗ cần người dùng kiểm lại. Ảnh không phải hóa đơn thì không trừ lượt. */
export async function readReceipt(owner: Owner, image: Blob): Promise<ReceiptResult> {
  assertCan(owner.plan, "receipt");
  takeAiTurn(owner.id);
  return withCredit(owner, "receipt", () => readImage(owner, image));
}

async function readImage(owner: Owner, image: Blob): Promise<ReceiptResult> {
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

/**
 * Lưu sau khi người dùng xác nhận. Kiểm hết trước, rồi ghi giao dịch và các khoản nợ chia tiền cùng một lần: lỗi một chỗ thì không ghi gì.
 * Lưu kèm ảnh thì tải ảnh lên sau khi kiểm xong, gắn vào giao dịch (chia tiền mà bạn không có phần thì không có giao dịch để gắn ảnh).
 * Trả mã các khoản vừa lưu, theo đúng thứ tự gửi lên, để màn hình cho sửa hay hoàn tác ngay.
 */
export async function saveSmart(owner: Owner, input: Omit<SaveSmartInput, "split"> & { split?: SaveSmartInput["split"] }, image: Blob | null) {
  for (const t of input.transactions) await assertTransactionValid(owner, t);
  const { split } = input;
  if (split) {
    assertCan(owner.plan, "split");
    const wallet = await walletRepo.find(owner.id, split.walletId);
    if (!wallet || wallet.isArchived) throw badRequest("Chọn ví bạn đã trả hóa đơn", "walletId");
    if (split.date > todayIn(owner.timezone)) throw badRequest("Ngày trên hóa đơn sau hôm nay, bạn sửa lại ngày", "date");
  }
  const withImage = input.source === "ocr" && input.keepImage && image && input.transactions.length > 0;
  if (withImage) await assertPhotoRoom(owner, " Bỏ chọn lưu kèm ảnh để lưu giao dịch không kèm ảnh.");
  const origin = { source: input.source, attachmentUrl: withImage ? await uploadReceipt(owner.id, image) : null };
  const people = split?.people ?? [];
  const rows = await ledger().$transaction([
    ...input.transactions.map((t) => transactionRepo.create(owner.id, t, origin)),
    ...people.map((p) =>
      debtRepo.create(owner.id, { direction: "lent", person: p.person, amount: p.amount, startDate: split!.date, dueDate: split!.dueDate, walletId: split!.walletId, note: p.note }),
    ),
  ]);
  const ids = rows.slice(0, input.transactions.length).map((r) => r.id);
  return { count: ids.length, ids, debtIds: rows.slice(input.transactions.length).map((r) => r.id) };
}
