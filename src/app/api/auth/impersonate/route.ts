import { stopImpersonation } from "@/server/auth/impersonate";
import { accountApi } from "@/server/http/handler";

/** Thoát khỏi "xem app như người dùng": đóng phiên mượn, trả lại phiên admin. */
export const DELETE = accountApi({}, async () => {
  const back = await stopImpersonation();
  return { back };
});
