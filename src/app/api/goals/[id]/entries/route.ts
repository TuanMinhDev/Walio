import { idParam, userApi } from "@/server/http/handler";
import { goalEntrySchema } from "@/server/modules/goals/schema";
import { addGoalEntry } from "@/server/modules/goals/service";

/** Góp, rút hoặc ghi đã mua: mỗi lần là một giao dịch có gắn mục tiêu. */
export const POST = userApi({ body: goalEntrySchema }, ({ user, params, body }) => addGoalEntry(user, idParam(params), body));
