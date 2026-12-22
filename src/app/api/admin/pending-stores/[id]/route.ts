import { adminApi, idParam } from "@/server/http/handler";
import { removePendingStore } from "@/server/modules/accounts/pending";

export const DELETE = adminApi({}, ({ params }) => removePendingStore(idParam(params)));
