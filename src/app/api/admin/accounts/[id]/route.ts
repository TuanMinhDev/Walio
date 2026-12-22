import { adminApi, idParam } from "@/server/http/handler";
import { accountNoteSchema } from "@/server/modules/accounts/schema";
import { getAccount, setAccountNote } from "@/server/modules/accounts/service";

export const GET = adminApi({}, ({ params }) => getAccount(idParam(params)));
export const PATCH = adminApi({ body: accountNoteSchema }, ({ user, params, body }) => setAccountNote(user.id, idParam(params), body.note));
