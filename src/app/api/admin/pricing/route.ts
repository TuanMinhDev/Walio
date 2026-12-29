import { adminApi } from "@/server/http/handler";
import { savePricing } from "@/server/modules/ai-plans/admin";
import { pricingSchema } from "@/server/modules/ai-plans/schema";

/** Bật, tắt phần gói Plus, Pro, Max trên trang Bảng giá. */
export const PUT = adminApi({ body: pricingSchema }, ({ user, body }) => savePricing(user.id, body));
