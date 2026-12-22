import { destroySession } from "@/server/auth/session";
import { publicApi } from "@/server/http/handler";

export const POST = publicApi({}, () => destroySession());
