import { idParam, userApi } from "@/server/http/handler";
import { categoryUpdateSchema } from "@/server/modules/categories/schema";
import { removeCategory, updateCategory } from "@/server/modules/categories/service";

export const PATCH = userApi({ body: categoryUpdateSchema }, ({ user, params, body }) => updateCategory(user.id, idParam(params), body));
export const DELETE = userApi({}, ({ user, params }) => removeCategory(user.id, idParam(params)));
