import { adminApi } from "@/server/http/handler";
import { addPendingStore, listPendingStores } from "@/server/modules/accounts/pending";
import { pendingStoreSchema } from "@/server/modules/accounts/schema";

/** Dựng bảng trong DB mới có thể lâu với DB ở xa. */
export const maxDuration = 120;

/** Nơi lưu admin gán trước cho người chưa đăng ký. */
export const GET = adminApi({}, () => listPendingStores());
export const POST = adminApi({ body: pendingStoreSchema }, ({ user, body }) => addPendingStore(user.id, body));
