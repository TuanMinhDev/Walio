import { adminApi } from "@/server/http/handler";
import { listAccounts } from "@/server/modules/accounts/service";

/** Mọi tài khoản người dùng, kèm nơi lưu sổ, ảnh và nhóm khóa AI. */
export const GET = adminApi({}, () => listAccounts());
