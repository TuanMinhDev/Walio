import { idParam, userApi } from "@/server/http/handler";
import { transactionSchema } from "@/server/modules/transactions/schema";
import { getTransaction, removeTransaction, updateTransaction } from "@/server/modules/transactions/service";

export const GET = userApi({}, ({ user, params }) => getTransaction(user.id, idParam(params)));
export const PUT = userApi({ body: transactionSchema }, ({ user, params, body }) => updateTransaction(user, idParam(params), body));
export const DELETE = userApi({}, ({ user, params }) => removeTransaction(user.id, idParam(params)));
