import { adminApi } from "@/server/http/handler";
import { addImageStore } from "@/server/modules/accounts/image-stores";
import { imageStoreSchema } from "@/server/modules/accounts/schema";

/** Thêm một kho ảnh riêng (Cloudinary) vào danh sách ở trang Kho ảnh. */
export const POST = adminApi({ body: imageStoreSchema }, ({ user, body }) => addImageStore(user.id, body));
