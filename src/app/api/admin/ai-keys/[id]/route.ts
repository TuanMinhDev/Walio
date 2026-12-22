import { adminApi, idParam } from "@/server/http/handler";
import { removeKey, updateKey } from "@/server/modules/ai/keys";
import { updateKeySchema } from "@/server/modules/ai/schema";

export const PATCH = adminApi({ body: updateKeySchema }, ({ params, body }) => updateKey(idParam(params), body));
export const DELETE = adminApi({}, ({ params }) => removeKey(idParam(params)));
