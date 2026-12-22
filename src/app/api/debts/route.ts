import { userApi } from "@/server/http/handler";
import { debtSchema } from "@/server/modules/debts/schema";
import { createDebt, listDebts } from "@/server/modules/debts/service";

export const GET = userApi({}, ({ user }) => listDebts(user));
export const POST = userApi({ body: debtSchema }, ({ user, body }) => createDebt(user, body));
