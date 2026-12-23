import { takeChallenge } from "@/server/auth/passkey-challenge";
import { relyingParty, verifyLogin } from "@/server/auth/passkeys";
import { createSession } from "@/server/auth/session";
import { publicApi } from "@/server/http/handler";
import { loginBody } from "../schema";

/** Máy đã ký đúng thử thách bằng khóa của tài khoản: mở phiên đăng nhập như khi gõ đúng mật khẩu. */
export const POST = publicApi({ body: loginBody }, async ({ req, body }) => {
  const { challenge } = await takeChallenge("login");
  await createSession(await verifyLogin(body.response, challenge, relyingParty(req.nextUrl)));
});
