import type { AiKey } from "@/generated/prisma/client";
import type { ZodType } from "zod";
import { db } from "@/server/db";
import { AppError } from "@/server/http/errors";
import { unseal } from "@/server/secrets";
import { generate, GeminiError, type Part } from "./gemini";
import { currentModel, keyState, listKeyRows } from "./keys";

const notice = (text: string) => text.slice(0, 255);

/** Khóa còn dùng được ngay, theo thứ tự ưu tiên. */
export const usableKeys = (rows: AiKey[], now = new Date()) => rows.filter((r) => keyState(r, now) === "ready");

/** Lý do không dùng được AI lúc này, null là dùng được. */
export async function aiUnavailableReason(now = new Date()) {
  const rows = (await listKeyRows()).filter((r) => r.isActive);
  if (!rows.length) return "Admin chưa nhập khóa Gemini";
  if (usableKeys(rows, now).length) return null;
  const resting = rows.filter((r) => keyState(r, now) === "resting").map((r) => r.cooldownUntil!.getTime());
  if (!resting.length) return "Các khóa Gemini đều không dùng được, nhờ admin kiểm tra";
  const minutes = Math.max(1, Math.ceil((Math.min(...resting) - now.getTime()) / 60_000));
  return `Các khóa Gemini đều đang hết lượt, thử lại sau khoảng ${minutes < 90 ? `${minutes} phút` : `${Math.round(minutes / 60)} giờ`}`;
}

type Request<T> = { system: string; parts: Part[]; schema: object; output: ZodType<T> };

/**
 * Hỏi Gemini, lần lượt qua các khóa: khóa hết lượt thì cho nghỉ tới lúc được dùng lại, khóa sai thì đánh dấu,
 * rồi chuyển sang khóa kế tiếp. Model sai hoặc nội dung không đọc được thì dừng và báo.
 */
export async function askGemini<T>({ system, parts, schema, output }: Request<T>): Promise<T> {
  const [rows, model] = await Promise.all([listKeyRows(), currentModel()]);
  let busy = false;
  for (const row of usableKeys(rows)) {
    const apiKey = unseal(row.secret);
    if (!apiKey) {
      await db.aiKey.update({ where: { id: row.id }, data: { status: "invalid", lastError: "Khóa được mã hóa bằng JWT_SECRET cũ, hãy nhập lại" } });
      continue;
    }
    let text: string;
    try {
      text = await generate(apiKey, model, { system, parts, schema });
    } catch (error) {
      if (!(error instanceof GeminiError)) throw error;
      if (error.kind === "quota") {
        const until = new Date(Date.now() + (error.retryAfterMs ?? 60_000));
        await db.aiKey.update({ where: { id: row.id }, data: { status: "exhausted", cooldownUntil: until, lastError: notice(error.message) } });
        continue;
      }
      if (error.kind === "invalid") {
        await db.aiKey.update({ where: { id: row.id }, data: { status: "invalid", lastError: notice(error.message) } });
        continue;
      }
      if (error.kind === "busy") {
        busy = true;
        continue;
      }
      if (error.kind === "model") throw new AppError(503, `Model ${model} không dùng được. Admin vào mục Khóa AI và ảnh để chọn model khác.`);
      throw new AppError(422, "AI chưa đọc được nội dung này, bạn thử lại hoặc nhập tay nhé");
    }
    await db.aiKey.update({
      where: { id: row.id },
      data: { status: "ok", cooldownUntil: null, lastError: null, lastUsedAt: new Date(), useCount: { increment: 1 } },
    });
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new AppError(502, "AI trả lời không đúng định dạng, bạn thử lại nhé");
    }
    const parsed = output.safeParse(json);
    if (!parsed.success) throw new AppError(502, "AI trả lời thiếu thông tin, bạn thử lại nhé");
    return parsed.data;
  }
  if (busy) throw new AppError(503, "Gemini đang quá tải, bạn thử lại sau ít phút");
  throw new AppError(503, (await aiUnavailableReason()) ?? "Chưa dùng được AI, bạn thử lại sau");
}
