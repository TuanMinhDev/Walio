import type { AiKey } from "@/generated/prisma/client";
import type { AiKeyDto, AiModelOption, AiSettings } from "@/lib/types";
import { db } from "@/server/db";
import { AppError, badRequest, notFound } from "@/server/http/errors";
import { hintOf, seal, unseal } from "@/server/secrets";
import { DEFAULT_MODEL, GeminiError, listModels } from "./gemini";
import type { AddKeyInput, UpdateKeyInput } from "./schema";

const MODEL_SETTING = "gemini_model";

export function keyState(key: Pick<AiKey, "isActive" | "status" | "cooldownUntil">, now = new Date()): AiKeyDto["state"] {
  if (!key.isActive) return "off";
  if (key.status === "invalid") return "invalid";
  return key.status === "exhausted" && key.cooldownUntil && key.cooldownUntil > now ? "resting" : "ready";
}

const toDto = (k: AiKey): AiKeyDto => ({
  id: k.id,
  label: k.label,
  hint: k.hint,
  isActive: k.isActive,
  state: keyState(k),
  cooldownUntil: k.cooldownUntil?.toISOString() ?? null,
  lastError: k.lastError,
  lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
  useCount: k.useCount,
});

/**
 * Khóa của một nhóm theo thứ tự dùng: khóa thêm trước dùng trước, hết lượt mới tới khóa sau.
 * ownerId rỗng là nhóm khóa chung, có là nhóm khóa riêng của tài khoản đó.
 */
export const listKeyRows = (ownerId: number | null = null) => db.aiKey.findMany({ where: { ownerId }, orderBy: { id: "asc" } });

/** Khóa riêng của một tài khoản, cho màn quản trị. */
export const keysOf = async (ownerId: number) => (await listKeyRows(ownerId)).map(toDto);

export async function currentModel() {
  const row = await db.appSetting.findUnique({ where: { key: MODEL_SETTING } });
  return row?.value || DEFAULT_MODEL;
}

export async function getAiSettings(): Promise<AiSettings> {
  const [keys, model] = await Promise.all([listKeyRows(), currentModel()]);
  return { keys: keys.map(toDto), model, defaultModel: DEFAULT_MODEL };
}

/**
 * Kiểm khóa bằng cách hỏi danh sách model. Khóa đang hết lượt vẫn nhận, vì khóa vẫn đúng.
 * ownerId: thêm vào nhóm khóa riêng của tài khoản đó, rỗng là nhóm khóa chung.
 * Một khóa chỉ nằm ở một nhóm, vì các nhóm dùng chung lượt của khóa đó.
 */
export async function addKey(adminId: number, { label, key }: AddKeyInput, ownerId: number | null = null) {
  if (ownerId !== null) {
    const owner = await db.user.findUnique({ where: { id: ownerId }, select: { role: true } });
    if (!owner) throw notFound("tài khoản");
    if (owner.role === "admin") throw badRequest("Tài khoản quản trị không dùng AI nên không cần khóa riêng");
  }
  const all = await db.aiKey.findMany({ select: { secret: true, ownerId: true } });
  if (all.some((r) => unseal(r.secret) === key)) throw badRequest("Khóa này đã có trong nhóm khóa chung hoặc nhóm khóa của một tài khoản", "key");
  const count = all.filter((r) => r.ownerId === ownerId).length;
  let status: AiKey["status"] = "ok";
  try {
    await listModels(key);
  } catch (error) {
    if (!(error instanceof GeminiError) || error.kind === "busy") throw new AppError(503, "Chưa kiểm tra được khóa vì không tới được Gemini, thử lại sau");
    if (error.kind !== "quota") throw badRequest(`Gemini không nhận khóa này: ${error.message}`, "key");
    status = "exhausted";
  }
  await db.aiKey.create({
    data: { label: label || `Khóa ${count + 1}`, secret: seal(key), hint: hintOf(key), status, createdById: adminId, ownerId },
  });
  return getAiSettings();
}

export async function updateKey(id: number, input: UpdateKeyInput) {
  const reset = input.reset ? { status: "ok" as const, cooldownUntil: null, lastError: null } : {};
  const { count } = await db.aiKey.updateMany({ where: { id }, data: { label: input.label, isActive: input.isActive, ...reset } });
  if (!count) throw notFound("khóa");
  return getAiSettings();
}

export async function removeKey(id: number) {
  const { count } = await db.aiKey.deleteMany({ where: { id } });
  if (!count) throw notFound("khóa");
  return getAiSettings();
}

export async function saveModel(adminId: number, model: string) {
  const data = { value: model, updatedById: adminId };
  await db.appSetting.upsert({ where: { key: MODEL_SETTING }, create: { key: MODEL_SETTING, ...data }, update: data });
  return getAiSettings();
}

/** Danh sách model lấy bằng khóa đầu tiên còn dùng được, ưu tiên khóa chung. */
export async function availableModels(): Promise<AiModelOption[]> {
  const rows = await db.aiKey.findMany({ orderBy: [{ ownerId: "asc" }, { id: "asc" }] });
  for (const row of rows) {
    const key = keyState(row) === "invalid" || !row.isActive ? null : unseal(row.secret);
    if (!key) continue;
    try {
      return await listModels(key);
    } catch (error) {
      if (error instanceof GeminiError && error.kind === "busy") break;
    }
  }
  throw new AppError(503, "Chưa lấy được danh sách model: cần ít nhất một khóa Gemini dùng được");
}
