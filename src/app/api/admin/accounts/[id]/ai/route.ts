import { adminApi, idParam } from "@/server/http/handler";
import { accountAi, setAccountAi } from "@/server/modules/ai-plans/admin";
import { giftCredits } from "@/server/modules/ai-plans/orders";
import { accountAiSchema, giftSchema } from "@/server/modules/ai-plans/schema";

/** Tab Gói AI của một người dùng. */
export const GET = adminApi({}, ({ params }) => accountAi(idParam(params)));
/** Lượt miễn phí riêng: theo mức chung, một số khác, hoặc không giới hạn. */
export const PUT = adminApi({ body: accountAiSchema }, ({ params, body }) => setAccountAi(idParam(params), body));
/** Tặng lượt. */
export const POST = adminApi({ body: giftSchema }, ({ user, params, body }) => giftCredits(user.id, idParam(params), body));
