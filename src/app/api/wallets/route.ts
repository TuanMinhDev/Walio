import { userApi } from "@/server/http/handler";
import { walletSchema } from "@/server/modules/wallets/schema";
import { createWallet, listWallets } from "@/server/modules/wallets/service";

export const GET = userApi({}, ({ user }) => listWallets(user.id));
export const POST = userApi({ body: walletSchema }, ({ user, body }) => createWallet(user.id, body));
