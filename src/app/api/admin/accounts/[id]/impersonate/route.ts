import { startImpersonation } from "@/server/auth/impersonate";
import { adminApi, idParam } from "@/server/http/handler";

/** Admin xem app như một người dùng để kiểm tra. Đổi cookie đăng nhập sang phiên mượn, cất lại phiên admin. */
export const POST = adminApi({}, ({ user, params }) => startImpersonation(user.id, idParam(params)));
