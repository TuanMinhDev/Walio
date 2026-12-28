import { accountApi } from "@/server/http/handler";
import { sendTestPush } from "@/server/modules/push/devices";

/** Nút Gửi thử. */
export const POST = accountApi({}, ({ user }) => sendTestPush(user));
