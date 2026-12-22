import { userApi } from "@/server/http/handler";
import { voiceTextSchema } from "@/server/modules/smart-entry/schema";
import { readVoice } from "@/server/modules/smart-entry/service";

/** Chữ trình duyệt đã nghe ra từ câu nói. */
export const POST = userApi({ body: voiceTextSchema }, ({ user, body }) => readVoice(user, { text: body.text }));
