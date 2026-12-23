import { idParam, userApi } from "@/server/http/handler";
import { goalUpdateSchema } from "@/server/modules/goals/schema";
import { getGoal, removeGoal, updateGoal } from "@/server/modules/goals/service";

export const GET = userApi({}, ({ user, params }) => getGoal(user, idParam(params)));
export const PATCH = userApi({ body: goalUpdateSchema }, ({ user, params, body }) => updateGoal(user, idParam(params), body));
export const DELETE = userApi({}, ({ user, params }) => removeGoal(user.id, idParam(params)));
