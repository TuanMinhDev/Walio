import { adminApi, idParam } from "@/server/http/handler";
import { removeStoragePool } from "@/server/modules/accounts/pool";

export const DELETE = adminApi({}, ({ params }) => removeStoragePool(idParam(params)));
