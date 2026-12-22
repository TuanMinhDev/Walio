import { userApi } from "@/server/http/handler";
import { copyBudgetSchema } from "@/server/modules/budgets/schema";
import { copyFromPreviousMonth } from "@/server/modules/budgets/service";

export const POST = userApi({ body: copyBudgetSchema }, ({ user, body }) => copyFromPreviousMonth(user.id, body.month));
