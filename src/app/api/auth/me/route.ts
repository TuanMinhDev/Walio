import { profileSchema } from "@/server/auth/schema";
import { updateProfile } from "@/server/auth/service";
import { userApi } from "@/server/http/handler";

export const GET = userApi({}, async ({ user }) => user);
export const PATCH = userApi({ body: profileSchema }, async ({ user, body }) => {
  await updateProfile(user.id, body.name);
});
