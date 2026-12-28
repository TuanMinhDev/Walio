import { accountApi } from "@/server/http/handler";
import { pushStatus, savePushPrefs } from "@/server/modules/push/devices";
import { pushPrefsSchema } from "@/server/modules/push/schema";

/** Thông báo đẩy của tài khoản: khóa công khai, loại đang bật, các máy đã bật. */
export const GET = accountApi({}, ({ user }) => pushStatus(user));

/** Bật tắt từng loại thông báo. */
export const PATCH = accountApi({ body: pushPrefsSchema }, ({ user, body }) => savePushPrefs(user, body.off));
