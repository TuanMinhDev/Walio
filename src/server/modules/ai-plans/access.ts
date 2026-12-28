import { dayStartIn } from "@/lib/dates";
import { canUse, lockMessage, TIER_NAMES, TIER_PHOTOS, type ProFeature } from "@/lib/plans";
import type { CurrentUser, UserPlan } from "@/lib/types";
import { AppError } from "@/server/http/errors";
import { ledger } from "@/server/ledger/context";

/** Mã lỗi khi gói đang dùng chưa có việc này: màn hình thấy mã này thì mời nâng gói. */
export const NEEDS_PRO = 403;

/** Chặn việc chỉ gói Pro và Max có, trước khi gọi AI hay ghi gì. */
export function assertCan(plan: UserPlan, feature: ProFeature) {
  if (!canUse(plan, feature)) throw new AppError(NEEDS_PRO, lockMessage(feature));
}

/**
 * Chặn lưu thêm ảnh khi hôm nay (theo múi giờ người dùng) đã lưu đủ số ảnh của gói. Đếm số ảnh khác nhau gắn vào giao dịch tạo hôm nay:
 * một ảnh hóa đơn gắn vào nhiều khoản vẫn là một ảnh. Gọi trước khi tải ảnh lên. Chưa có gói thì lệnh ghi đã bị chặn từ trước.
 */
export async function assertPhotoRoom(owner: Pick<CurrentUser, "id" | "timezone" | "plan">, withoutImage: string) {
  const { tier } = owner.plan;
  if (!tier) return;
  const limit = TIER_PHOTOS[tier];
  const photos = await ledger().transaction.findMany({
    where: { userId: owner.id, attachmentUrl: { not: null }, createdAt: { gte: dayStartIn(owner.timezone) } },
    distinct: ["attachmentUrl"],
    select: { attachmentUrl: true },
    take: limit,
  });
  if (photos.length >= limit) throw new AppError(NEEDS_PRO, `Hôm nay bạn đã lưu đủ ${limit} ảnh của gói ${TIER_NAMES[tier]}.${withoutImage} Mai lưu tiếp được, hoặc nâng cấp gói để lưu nhiều ảnh hơn.`);
}
