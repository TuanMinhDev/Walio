import { profileSchema } from "@/server/auth/schema";
import { updateProfile } from "@/server/auth/service";
import { accountApi } from "@/server/http/handler";

export const GET = accountApi({}, async ({ user }) => user);
export const PATCH = accountApi({ body: profileSchema }, async ({ user, body }) => {
  await updateProfile(user.id, body.name);
});
