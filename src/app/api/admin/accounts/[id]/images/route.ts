import { adminApi, idParam } from "@/server/http/handler";
import { setImagesSchema } from "@/server/modules/accounts/schema";
import { setImages } from "@/server/modules/accounts/service";

/** Chép từng ảnh sang Cloudinary khác có thể lâu khi tài khoản có nhiều ảnh. */
export const maxDuration = 300;

/** Đổi Cloudinary của tài khoản và chuyển ảnh sang. { shared: true } là về Cloudinary chung. */
export const PUT = adminApi({ body: setImagesSchema }, ({ user, params, body }) => setImages(user.id, idParam(params), body));
