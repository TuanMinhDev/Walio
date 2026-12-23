import { keepChallenge } from "@/server/auth/passkey-challenge";
import { registrationOptions, relyingParty } from "@/server/auth/passkeys";
import { accountApi } from "@/server/http/handler";

/** Bước một khi bật Face ID: máy chủ đưa thử thách, trình duyệt nhờ máy tạo khóa. */
export const POST = accountApi({}, async ({ req, user }) => {
  const options = await registrationOptions(user, relyingParty(req.nextUrl));
  await keepChallenge({ challenge: options.challenge, purpose: "register", userId: user.id });
  return options;
});
