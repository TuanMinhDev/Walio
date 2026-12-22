import { adminApi, publicApi } from "@/server/http/handler";
import { getThemeSetting, saveTheme, themeSchema } from "@/server/modules/settings/service";

export const GET = publicApi({}, async () => ({ theme: (await getThemeSetting()).theme }));
export const PUT = adminApi({ body: themeSchema }, ({ user, body }) => saveTheme(user.id, body.theme));
