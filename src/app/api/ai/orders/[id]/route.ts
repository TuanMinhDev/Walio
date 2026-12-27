import { idParam, userApi } from "@/server/http/handler";
import { cancelOrder, markSent, orderPayment } from "@/server/modules/ai-plans/orders";
import { sentSchema } from "@/server/modules/ai-plans/schema";

/** Mở lại mã QR của đơn chưa xong. */
export const GET = userApi({}, ({ user, params }) => orderPayment(user, idParam(params)));
/** Tôi đã chuyển khoản. */
export const PATCH = userApi({ body: sentSchema }, ({ user, params }) => markSent(user, idParam(params)));
export const DELETE = userApi({}, ({ user, params }) => cancelOrder(user, idParam(params)));
