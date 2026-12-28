import { userApi } from "@/server/http/handler";
import { startOrder } from "@/server/modules/ai-plans/orders";
import { startOrderSchema } from "@/server/modules/ai-plans/schema";

/** Bấm mua một gói: trả mã QR chuyển khoản của đơn. */
export const POST = userApi({ body: startOrderSchema, anyPlan: true }, ({ user, body }) => startOrder(user, body.planId));
