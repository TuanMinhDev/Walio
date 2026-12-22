import { adminApi } from "@/server/http/handler";
import { cloudSchema, getSharedCloudSetting, removeSharedCloud, saveSharedCloud } from "@/server/modules/cloudinary/service";

// Bọc trong { setting }: trả thẳng null thì handler đổi thành { ok: true } và màn hình tưởng đã có Cloudinary.
export const GET = adminApi({}, async () => ({ setting: await getSharedCloudSetting() }));
export const PUT = adminApi({ body: cloudSchema }, async ({ user, body }) => ({ setting: await saveSharedCloud(user.id, body) }));
export const DELETE = adminApi({}, async () => {
  await removeSharedCloud();
});
