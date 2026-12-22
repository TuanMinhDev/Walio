import { monthOf, todayIn } from "@/lib/dates";
import { userApi } from "@/server/http/handler";
import { monthQuerySchema } from "@/server/modules/budgets/schema";
import { getMonthReport } from "@/server/modules/reports/service";

export const GET = userApi({ query: monthQuerySchema }, ({ user, query }) => {
  const today = todayIn(user.timezone);
  return getMonthReport(user.id, query.month ?? monthOf(today), today);
});
