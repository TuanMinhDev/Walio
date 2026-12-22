import { changePasswordSchema } from "@/server/auth/schema";
import { changePassword } from "@/server/auth/service";
import { createSession } from "@/server/auth/session";
import { accountApi } from "@/server/http/handler";

/** Máy đang dùng nhận JWT mới, các máy khác phải đăng nhập lại. */
export const POST = accountApi({ body: changePasswordSchema }, async ({ user, body }) => {
  await createSession(await changePassword(user.id, body));
});
