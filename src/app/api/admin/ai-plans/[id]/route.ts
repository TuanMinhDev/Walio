import { adminApi, idParam } from "@/server/http/handler";
import { deletePlan, updatePlan } from "@/server/modules/ai-plans/admin";
import { planPatchSchema } from "@/server/modules/ai-plans/schema";

export const PATCH = adminApi({ body: planPatchSchema }, ({ params, body }) => updatePlan(idParam(params), body));
export const DELETE = adminApi({}, ({ params }) => deletePlan(idParam(params)));
