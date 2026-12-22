import { changePasswordSchema } from "@/server/auth/schema";
import { changePassword } from "@/server/auth/service";
import { destroyOtherSessions } from "@/server/auth/session";
import { userApi } from "@/server/http/handler";

export const POST = userApi({ body: changePasswordSchema }, async ({ user, body }) => {
  await changePassword(user.id, body);
  await destroyOtherSessions(user.id);
});
