import { adminApi, idParam } from "@/server/http/handler";
import { accountAi, setAccountAi } from "@/server/modules/ai-plans/admin";
import { giftAccount } from "@/server/modules/ai-plans/orders";
import { accountAiSchema, giftSchema } from "@/server/modules/ai-plans/schema";

/** Tab Gói của một người dùng. */
export const GET = adminApi({}, ({ params }) => accountAi(idParam(params)));
/** Lượt AI mỗi tháng: theo gói, một số khác, hoặc không giới hạn. */
export const PUT = adminApi({ body: accountAiSchema }, ({ params, body }) => setAccountAi(idParam(params), body));
/** Tặng gói hoặc lượt AI lẻ. */
export const POST = adminApi({ body: giftSchema }, ({ user, params, body }) => giftAccount(user.id, idParam(params), body));
