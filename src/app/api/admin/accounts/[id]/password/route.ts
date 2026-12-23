import { resetPasswordSchema } from "@/server/auth/schema";
import { resetPassword } from "@/server/auth/service";
import { adminApi, idParam } from "@/server/http/handler";

/** Người dùng quên mật khẩu: admin đặt mật khẩu mới, không cần mật khẩu cũ. */
export const POST = adminApi({ body: resetPasswordSchema }, async ({ params, body }) => {
  await resetPassword(idParam(params), body.password);
});
