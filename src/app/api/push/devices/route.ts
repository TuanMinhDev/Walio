import { z } from "zod";
import { accountApi } from "@/server/http/handler";
import { forgetDevice, saveDevice } from "@/server/modules/push/devices";
import { endpointSchema, subscribeSchema } from "@/server/modules/push/schema";

/** Bật thông báo trên máy này. refresh: app tự đồng bộ lúc mở, chỉ cập nhật máy đã bật sẵn. */
export const POST = accountApi({ body: subscribeSchema.extend({ refresh: z.boolean().default(false) }) }, ({ user, body }) => saveDevice(user, body, body.refresh));

/** Tắt thông báo trên máy này, hoặc lúc đăng xuất. */
export const DELETE = accountApi({ body: endpointSchema }, ({ user, body }) => forgetDevice(user, body.endpoint));
