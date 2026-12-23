import { keepChallenge } from "@/server/auth/passkey-challenge";
import { loginOptions, relyingParty } from "@/server/auth/passkeys";
import { publicApi } from "@/server/http/handler";

/** Bước một khi đăng nhập bằng khuôn mặt. */
export const POST = publicApi({}, async ({ req }) => {
  const options = await loginOptions(relyingParty(req.nextUrl));
  await keepChallenge({ challenge: options.challenge, purpose: "login" });
  return options;
});
