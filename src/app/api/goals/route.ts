import { userApi } from "@/server/http/handler";
import { goalSchema } from "@/server/modules/goals/schema";
import { createGoal, listGoals } from "@/server/modules/goals/service";

export const GET = userApi({}, ({ user }) => listGoals(user));
export const POST = userApi({ body: goalSchema }, ({ user, body }) => createGoal(user, body));
