import { accountApi, idParam } from "@/server/http/handler";
import { removeDevice } from "@/server/modules/push/devices";

/** Bỏ một máy trong danh sách máy đã bật. */
export const DELETE = accountApi({}, ({ user, params }) => removeDevice(user, idParam(params)));
