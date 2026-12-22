import { adminApi, idParam } from "@/server/http/handler";
import { removeStoreQuery, storeUpdateSchema } from "@/server/modules/stores/schema";
import { removeStore, updateStore } from "@/server/modules/stores/service";

export const PATCH = adminApi({ body: storeUpdateSchema }, ({ params, body }) => updateStore(idParam(params), body));
export const DELETE = adminApi({ query: removeStoreQuery }, async ({ params, query }) => ({ moved: await removeStore(idParam(params), query.keep === "1") }));
