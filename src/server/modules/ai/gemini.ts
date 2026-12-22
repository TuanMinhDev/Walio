/**
 * Gọi thẳng REST API của Gemini. Tài liệu: ai.google.dev/gemini-api/docs
 * Lỗi được xếp loại để biết nên đổi khóa (hết lượt, khóa sai) hay báo người dùng.
 */
const BASE = "https://generativelanguage.googleapis.com/v1beta";
const TIMEOUT_MS = 60_000;

/** Bí danh Google tự trỏ tới bản Flash mới nhất. Admin chọn model khác được ở mục Khóa AI. */
export const DEFAULT_MODEL = "gemini-flash-latest";

export type GeminiFailure = "quota" | "invalid" | "model" | "busy" | "bad";

export class GeminiError extends Error {
  constructor(
    readonly kind: GeminiFailure,
    message: string,
    /** Với quota: nghỉ bao lâu rồi dùng lại khóa này. */
    readonly retryAfterMs?: number,
  ) {
    super(message);
  }
}

type ErrorDetail = { "@type"?: string; reason?: string; retryDelay?: string; violations?: { quotaId?: string; quotaMetric?: string }[] };
type ErrorBody = { error?: { code?: number; status?: string; message?: string; details?: ErrorDetail[] } };

/** Số mili giây tới nửa đêm giờ Thái Bình Dương, lúc hạn mức theo ngày của Gemini được làm mới. */
export function msUntilPacificMidnight(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return ((24 - get("hour")) * 3600 - get("minute") * 60 - get("second")) * 1000;
}

const MINUTE = 60_000;

/** Xếp loại lỗi từ mã HTTP và nội dung Gemini trả về. */
export function classifyError(status: number, body: ErrorBody | null, now = new Date()): GeminiError {
  const error = body?.error;
  const message = error?.message ?? `Gemini trả mã ${status}`;
  const details = error?.details ?? [];
  if (status === 429 || error?.status === "RESOURCE_EXHAUSTED") {
    const quotaIds = details.flatMap((d) => d.violations ?? []).map((v) => `${v.quotaId ?? ""} ${v.quotaMetric ?? ""}`).join(" ");
    if (/PerDay/i.test(quotaIds)) return new GeminiError("quota", "Hết lượt trong ngày", msUntilPacificMidnight(now) + MINUTE);
    const delay = details.find((d) => d.retryDelay)?.retryDelay;
    const seconds = delay ? Number.parseFloat(delay) : NaN;
    return new GeminiError("quota", "Hết lượt tạm thời", Number.isFinite(seconds) ? Math.ceil(seconds) * 1000 + 2000 : MINUTE);
  }
  const reason = details.find((d) => d.reason)?.reason ?? "";
  if (status === 401 || status === 403 || reason === "API_KEY_INVALID" || /API key (not valid|expired)/i.test(message)) {
    return new GeminiError("invalid", message);
  }
  if (status === 404) return new GeminiError("model", message);
  if (status >= 500) return new GeminiError("busy", message);
  return new GeminiError("bad", message);
}

async function request(path: string, apiKey: string, init: RequestInit = {}) {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json", ...init.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new GeminiError("busy", "Không tới được Gemini");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw classifyError(response.status, body);
  return body;
}

export type Part = { text: string } | { inline_data: { mime_type: string; data: string } };

/** Gửi yêu cầu, bắt Gemini trả JSON theo schema, trả về chuỗi JSON. */
export async function generate(apiKey: string, model: string, input: { system: string; parts: Part[]; schema: object }) {
  const body = await request(`/models/${encodeURIComponent(model)}:generateContent`, apiKey, {
    method: "POST",
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: input.system }] },
      contents: [{ role: "user", parts: input.parts }],
      generationConfig: { responseMimeType: "application/json", responseSchema: input.schema },
    }),
  });
  const candidate = body?.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((p: { thought?: boolean; text?: string }) => !p.thought && typeof p.text === "string")
    .map((p: { text: string }) => p.text)
    .join("");
  if (!text) throw new GeminiError("bad", candidate?.finishReason === "SAFETY" ? "Gemini từ chối nội dung này" : "Gemini không trả lời");
  return text;
}

type ModelInfo = { name: string; displayName?: string; supportedGenerationMethods?: string[] };

/** Các model tạo nội dung được, bỏ model chuyên ảnh, giọng đọc, nhúng. Cũng dùng để kiểm khóa có đúng không. */
export async function listModels(apiKey: string) {
  const body = await request("/models?pageSize=200", apiKey);
  return ((body?.models ?? []) as ModelInfo[])
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => ({ id: m.name.replace(/^models\//, ""), name: m.displayName ?? m.name }))
    .filter((m) => /^gemini/.test(m.id) && !/(image|tts|embedding|live|audio|robotics|computer)/i.test(m.id));
}
