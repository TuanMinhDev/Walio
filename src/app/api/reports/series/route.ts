import { monthOf, todayIn } from "@/lib/dates";
import { userApi } from "@/server/http/handler";
import { seriesQuerySchema } from "@/server/modules/reports/schema";
import { getSeries } from "@/server/modules/reports/series";

export const GET = userApi({ query: seriesQuerySchema }, ({ user, query }) => {
  const today = todayIn(user.timezone);
  return getSeries(user.id, query.period, query.month ?? monthOf(today), today);
});
