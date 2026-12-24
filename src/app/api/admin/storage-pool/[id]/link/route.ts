import { adminApi, idParam } from "@/server/http/handler";
import { revealPoolLink } from "@/server/modules/accounts/pool";

/** Link kết nối đầy đủ (có mật khẩu) của một DB trong kho, để admin truy vấn khi cần. Chỉ admin gọi được. */
export const GET = adminApi({}, async ({ params }) => ({ link: await revealPoolLink(idParam(params)) }));
