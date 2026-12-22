import { registerSchema } from "@/server/auth/schema";
import { register } from "@/server/auth/service";
import { createSession } from "@/server/auth/session";
import { publicApi } from "@/server/http/handler";

export const POST = publicApi({ body: registerSchema }, async ({ body }) => createSession(await register(body)));
