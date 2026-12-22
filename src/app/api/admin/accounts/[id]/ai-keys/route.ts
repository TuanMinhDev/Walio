import { adminApi, idParam } from "@/server/http/handler";
import { addKeySchema } from "@/server/modules/ai/schema";
import { addAccountKey } from "@/server/modules/accounts/service";

/** Thêm khóa vào nhóm khóa riêng của tài khoản. Sửa, tắt, xóa từng khóa dùng chung route /admin/ai-keys/[id]. */
export const POST = adminApi({ body: addKeySchema }, ({ user, params, body }) => addAccountKey(user.id, idParam(params), body));
