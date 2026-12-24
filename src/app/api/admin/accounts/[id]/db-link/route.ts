import { adminApi, idParam } from "@/server/http/handler";
import { revealAccountDbLink } from "@/server/modules/accounts/pool";

/** Link DB riêng (có mật khẩu) của một tài khoản, để admin truy vấn khi cần. null là tài khoản dùng DB chung. */
export const GET = adminApi({}, async ({ params }) => ({ link: await revealAccountDbLink(idParam(params)) }));
