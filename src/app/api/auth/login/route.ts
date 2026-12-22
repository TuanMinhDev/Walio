import { loginSchema } from "@/server/auth/schema";
import { login } from "@/server/auth/service";
import { createSession } from "@/server/auth/session";
import { publicApi } from "@/server/http/handler";

export const POST = publicApi({ body: loginSchema }, async ({ body }) => createSession(await login(body)));
