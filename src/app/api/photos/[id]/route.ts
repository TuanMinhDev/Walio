import { idParam, userApi } from "@/server/http/handler";
import { removePhoto } from "@/server/modules/photos/service";

/** Bỏ ảnh khỏi giao dịch, giao dịch vẫn giữ. */
export const DELETE = userApi({}, async ({ user, params }) => {
  await removePhoto(user.id, idParam(params));
});
