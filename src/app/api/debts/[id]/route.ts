import { idParam, userApi } from "@/server/http/handler";
import { debtUpdateSchema } from "@/server/modules/debts/schema";
import { removeDebt, updateDebt } from "@/server/modules/debts/service";

export const PATCH = userApi({ body: debtUpdateSchema }, ({ user, params, body }) => updateDebt(user, idParam(params), body));
export const DELETE = userApi({}, ({ user, params }) => removeDebt(user.id, idParam(params)));
