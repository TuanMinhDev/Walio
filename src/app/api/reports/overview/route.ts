import { monthOf, todayIn } from "@/lib/dates";
import { userApi } from "@/server/http/handler";
import { getOverview } from "@/server/modules/reports/service";

export const GET = userApi({}, ({ user }) => {
  const today = todayIn(user.timezone);
  return getOverview(user.id, monthOf(today), today);
});
