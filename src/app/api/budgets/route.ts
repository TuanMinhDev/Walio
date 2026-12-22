import { monthOf, todayIn } from "@/lib/dates";
import { userApi } from "@/server/http/handler";
import { budgetSchema, monthQuerySchema } from "@/server/modules/budgets/schema";
import { getBudgetMonth, saveBudgetMonth } from "@/server/modules/budgets/service";

export const GET = userApi({ query: monthQuerySchema }, ({ user, query }) => {
  const today = todayIn(user.timezone);
  return getBudgetMonth(user.id, query.month ?? monthOf(today), today);
});
export const PUT = userApi({ body: budgetSchema }, ({ user, body }) => saveBudgetMonth(user.id, body));
