import { badRequest } from "@/server/http/errors";

type Rule = { types: string[]; maxBytes: number; what: string };

/** Ảnh đã được trình duyệt thu nhỏ trước khi gửi, nên vài MB là quá đủ. */
export const IMAGE_RULE: Rule = { types: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"], maxBytes: 6 * 1024 * 1024, what: "Ảnh" };
export const AUDIO_RULE: Rule = {
  types: ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/aac", "audio/x-m4a"],
  maxBytes: 4 * 1024 * 1024,
  what: "Đoạn ghi âm",
};

/** Lấy tệp trong form và kiểm loại, dung lượng. Không có tệp thì null. */
export function fileFrom(form: FormData, name: string, rule: Rule): Blob | null {
  const value = form.get(name);
  if (value === null || value === "") return null;
  if (!(value instanceof Blob) || !value.size) throw badRequest(`${rule.what} gửi lên bị hỏng`, name);
  const type = value.type.split(";")[0].trim().toLowerCase();
  if (!rule.types.includes(type)) throw badRequest(`${rule.what} chưa đúng định dạng`, name);
  if (value.size > rule.maxBytes) throw badRequest(`${rule.what} quá lớn, tối đa ${Math.round(rule.maxBytes / 1024 / 1024)} MB`, name);
  return value;
}

export async function toInlineData(file: Blob) {
  return { mime_type: file.type.split(";")[0].trim().toLowerCase(), data: Buffer.from(await file.arrayBuffer()).toString("base64") };
}
