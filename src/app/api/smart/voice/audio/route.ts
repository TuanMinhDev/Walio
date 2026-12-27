import { badRequest } from "@/server/http/errors";
import { readForm, userApi } from "@/server/http/handler";
import { AUDIO_RULE, fileFrom } from "@/server/modules/smart-entry/files";
import { voiceHistorySchema } from "@/server/modules/smart-entry/schema";
import { readVoice } from "@/server/modules/smart-entry/service";

/** Đoạn ghi âm, dùng khi trình duyệt không tự nghe ra chữ được. history (JSON, không bắt buộc): các lượt trước khi AI hỏi lại. */
export const POST = userApi({}, async ({ req, user }) => {
  const form = await readForm(req);
  const audio = fileFrom(form, "audio", AUDIO_RULE);
  if (!audio) throw badRequest("Chưa có đoạn ghi âm", "audio");
  const raw = form.get("history");
  let history: unknown = [];
  try {
    if (typeof raw === "string" && raw) history = JSON.parse(raw);
  } catch {
    throw badRequest("Dữ liệu gửi lên không đúng định dạng");
  }
  const parsed = voiceHistorySchema.safeParse(history);
  if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Dữ liệu gửi lên không đúng định dạng");
  return readVoice(user, { audio, history: parsed.data });
});
