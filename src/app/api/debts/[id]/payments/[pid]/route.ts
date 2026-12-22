import { idParam, userApi } from "@/server/http/handler";
import { removeDebtPayment } from "@/server/modules/debts/service";

export const DELETE = userApi({}, ({ user, params }) => removeDebtPayment(user.id, idParam(params), idParam({ id: params.pid })));
