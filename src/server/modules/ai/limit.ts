import { AppError } from "@/server/http/errors";

/** Mỗi người tối đa bấm AI 30 lần trong 10 phút, để một người không dùng hết lượt của cả app. Lưu trong bộ nhớ. */
const WINDOW_MS = 10 * 60_000;
const MAX_CALLS = 30;
const calls = new Map<number, number[]>();

export function takeAiTurn(userId: number, now = Date.now()) {
  const recent = (calls.get(userId) ?? []).filter((t) => t > now - WINDOW_MS);
  if (recent.length >= MAX_CALLS) throw new AppError(429, "Bạn dùng AI hơi nhiều, nghỉ vài phút rồi thử lại nhé");
  recent.push(now);
  calls.set(userId, recent);
}
