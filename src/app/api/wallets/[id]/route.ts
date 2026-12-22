import { idParam, userApi } from "@/server/http/handler";
import { walletUpdateSchema } from "@/server/modules/wallets/schema";
import { removeWallet, updateWallet } from "@/server/modules/wallets/service";

export const PATCH = userApi({ body: walletUpdateSchema }, ({ user, params, body }) => updateWallet(user.id, idParam(params), body));
export const DELETE = userApi({}, ({ user, params }) => removeWallet(user.id, idParam(params)));
