import { userApi } from "@/server/http/handler";
import { myAiPlan } from "@/server/modules/ai-plans/orders";

/** Màn Gói: gói đang dùng, lượt AI tháng này, các gói đang bán, lịch sử mua. */
export const GET = userApi({}, ({ user }) => myAiPlan(user));
