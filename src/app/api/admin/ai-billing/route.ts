import { adminApi } from "@/server/http/handler";
import { saveBilling } from "@/server/modules/ai-plans/admin";
import { billingSchema } from "@/server/modules/ai-plans/schema";

/** Đổi lượt miễn phí mỗi tháng của mọi người, hoặc tài khoản nhận tiền mua gói. */
export const PUT = adminApi({ body: billingSchema }, ({ user, body }) => saveBilling(user.id, body));
