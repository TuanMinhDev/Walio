import { adminApi } from "@/server/http/handler";
import { getStoreMap } from "@/server/modules/accounts/store-map";

/** Sơ đồ kho: tài khoản nào dùng DB nào, kho ảnh nào, nhóm khóa AI nào. */
export const GET = adminApi({}, () => getStoreMap());
