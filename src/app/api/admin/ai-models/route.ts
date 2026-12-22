import { adminApi } from "@/server/http/handler";
import { availableModels } from "@/server/modules/ai/keys";

export const GET = adminApi({}, () => availableModels());
