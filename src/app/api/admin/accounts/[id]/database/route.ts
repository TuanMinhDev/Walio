import { adminApi, idParam } from "@/server/http/handler";
import { setDatabaseSchema } from "@/server/modules/accounts/schema";
import { setDatabase } from "@/server/modules/accounts/service";

/** Chép cả sổ sang DB khác có thể lâu với sổ lớn hoặc DB ở xa. */
export const maxDuration = 300;

/** Đổi DB của tài khoản và chuyển sổ sang. dbUrl trống là về DB chung. */
export const PUT = adminApi({ body: setDatabaseSchema }, ({ user, params, body }) => setDatabase(user.id, idParam(params), body));
