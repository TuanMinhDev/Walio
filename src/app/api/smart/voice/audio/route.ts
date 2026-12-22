import { badRequest } from "@/server/http/errors";
import { readForm, userApi } from "@/server/http/handler";
import { AUDIO_RULE, fileFrom } from "@/server/modules/smart-entry/files";
import { readVoice } from "@/server/modules/smart-entry/service";

/** Đoạn ghi âm, dùng khi trình duyệt không tự nghe ra chữ được. */
export const POST = userApi({}, async ({ req, user }) => {
  const audio = fileFrom(await readForm(req), "audio", AUDIO_RULE);
  if (!audio) throw badRequest("Chưa có đoạn ghi âm", "audio");
  return readVoice(user, { audio });
});
