import { removePasskey } from "@/server/auth/passkeys";
import { accountApi } from "@/server/http/handler";

/** Tắt đăng nhập bằng khuôn mặt trên một máy (ví dụ máy cũ đã bán). */
export const DELETE = accountApi({}, async ({ user, params }) => {
  await removePasskey(user.id, params.id);
});
