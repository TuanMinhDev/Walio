import { takeChallenge } from "@/server/auth/passkey-challenge";
import { listPasskeys, relyingParty, saveRegistration } from "@/server/auth/passkeys";
import { forbidden } from "@/server/http/errors";
import { accountApi } from "@/server/http/handler";
import { registrationBody } from "./schema";

/** Các máy đã bật đăng nhập bằng khuôn mặt. */
export const GET = accountApi({}, ({ user }) => listPasskeys(user.id));

/** Lưu khóa vừa tạo trên máy này. */
export const POST = accountApi({ body: registrationBody }, async ({ req, user, body }) => {
  const { challenge, userId } = await takeChallenge("register");
  if (userId !== user.id) throw forbidden();
  await saveRegistration(user.id, body.response, challenge, relyingParty(req.nextUrl), req.headers.get("user-agent") ?? "");
});
