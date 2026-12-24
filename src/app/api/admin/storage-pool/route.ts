import { adminApi } from "@/server/http/handler";
import { addStoragePool, listStoragePool } from "@/server/modules/accounts/pool";
import { storagePoolSchema } from "@/server/modules/accounts/schema";

/** Dựng bảng trong DB mới có thể lâu với DB ở xa. */
export const maxDuration = 120;

/** Kho DB trống cấp tự động làm DB riêng cho người mới đăng ký. */
export const GET = adminApi({}, () => listStoragePool());
export const POST = adminApi({ body: storagePoolSchema }, ({ user, body }) => addStoragePool(user.id, body));
