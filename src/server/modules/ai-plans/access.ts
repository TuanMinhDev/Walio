import { canUse, lockMessage, type ProFeature } from "@/lib/plans";
import type { UserPlan } from "@/lib/types";
import { AppError } from "@/server/http/errors";

/** Mã lỗi khi gói đang dùng chưa có việc này: màn hình thấy mã này thì mời nâng gói. */
export const NEEDS_PRO = 403;

/** Chặn việc chỉ gói Pro và Max có, trước khi gọi AI hay ghi gì. */
export function assertCan(plan: UserPlan, feature: ProFeature) {
  if (!canUse(plan, feature)) throw new AppError(NEEDS_PRO, lockMessage(feature));
}
