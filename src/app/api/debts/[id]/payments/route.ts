import { idParam, userApi } from "@/server/http/handler";
import { debtPaymentSchema } from "@/server/modules/debts/schema";
import { addDebtPayment } from "@/server/modules/debts/service";

export const POST = userApi({ body: debtPaymentSchema }, ({ user, params, body }) => addDebtPayment(user, idParam(params), body));
