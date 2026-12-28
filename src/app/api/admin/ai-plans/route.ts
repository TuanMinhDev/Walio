import { adminApi } from "@/server/http/handler";
import { adminAiOverview, createPlan } from "@/server/modules/ai-plans/admin";
import { planSchema } from "@/server/modules/ai-plans/schema";

/** Trang Gói của admin: đơn chờ xác nhận, số người theo gói, tài khoản nhận tiền, các gói. */
export const GET = adminApi({}, () => adminAiOverview());
export const POST = adminApi({ body: planSchema }, ({ body }) => createPlan(body));
