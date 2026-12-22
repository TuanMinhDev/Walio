import { adminApi } from "@/server/http/handler";
import { storeSchema } from "@/server/modules/stores/schema";
import { createStore, listStores } from "@/server/modules/stores/service";

export const GET = adminApi({}, () => listStores());
export const POST = adminApi({ body: storeSchema }, ({ user, body }) => createStore(user.id, body));
