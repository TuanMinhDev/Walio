import { formJson, readForm, userApi } from "@/server/http/handler";
import { momentSchema, photoQuerySchema } from "@/server/modules/photos/schema";
import { listPhotoMonth, recentPhotos, saveMoment } from "@/server/modules/photos/service";
import { fileFrom, IMAGE_RULE } from "@/server/modules/smart-entry/files";

/** ?month=2026-12: ảnh cả tháng để vẽ lịch. Không có month: ảnh mới nhất (recent, mặc định 12). */
export const GET = userApi({ query: photoQuerySchema }, async ({ user, query }) =>
  query.month ? listPhotoMonth(user.id, query.month) : { items: await recentPhotos(user.id, query.recent) },
);

/** Chụp món: form gồm data (JSON một giao dịch thu hoặc chi) và image (ảnh, bắt buộc). */
export const POST = userApi({}, async ({ req, user }) => {
  const form = await readForm(req);
  return saveMoment(user, formJson(form, momentSchema), fileFrom(form, "image", IMAGE_RULE));
});
