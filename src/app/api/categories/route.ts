import { userApi } from "@/server/http/handler";
import { categorySchema } from "@/server/modules/categories/schema";
import { createCategory, listCategories } from "@/server/modules/categories/service";

export const GET = userApi({}, ({ user }) => listCategories(user.id));
export const POST = userApi({ body: categorySchema }, ({ user, body }) => createCategory(user.id, body));
