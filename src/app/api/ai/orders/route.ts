import { userApi } from "@/server/http/handler";
import { startOrder, startUpgrade } from "@/server/modules/ai-plans/orders";
import { startOrderSchema } from "@/server/modules/ai-plans/schema";

/** Bấm mua một gói, hoặc nâng cấp gói đang dùng: trả mã QR chuyển khoản của đơn. */
export const POST = userApi({ body: startOrderSchema, anyPlan: true }, ({ user, body }) => ("upgrade" in body ? startUpgrade(user, body.upgrade) : startOrder(user, body.planId)));
