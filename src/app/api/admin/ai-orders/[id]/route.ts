import { adminApi, idParam } from "@/server/http/handler";
import { decideOrder } from "@/server/modules/ai-plans/orders";
import { decideSchema } from "@/server/modules/ai-plans/schema";

/** Xác nhận đã nhận tiền (cộng lượt) hoặc từ chối một đơn. */
export const POST = adminApi({ body: decideSchema }, ({ user, params, body }) => decideOrder(user.id, idParam(params), body));
