import { adminApi } from "@/server/http/handler";
import { addKey, getAiSettings, saveModel } from "@/server/modules/ai/keys";
import { addKeySchema, modelSchema } from "@/server/modules/ai/schema";

export const GET = adminApi({}, () => getAiSettings());
export const POST = adminApi({ body: addKeySchema }, ({ user, body }) => addKey(user.id, body));
/** Đổi model dùng cho mọi khóa. */
export const PUT = adminApi({ body: modelSchema }, ({ user, body }) => saveModel(user.id, body.model));
