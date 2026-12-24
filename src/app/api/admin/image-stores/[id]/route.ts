import { adminApi, idParam } from "@/server/http/handler";
import { removeImageStore } from "@/server/modules/accounts/image-stores";

/** Bỏ một kho ảnh chưa ai dùng khỏi danh sách. */
export const DELETE = adminApi({}, ({ params }) => removeImageStore(idParam(params)));
