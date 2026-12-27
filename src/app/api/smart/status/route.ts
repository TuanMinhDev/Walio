import { userApi } from "@/server/http/handler";
import { smartStatus } from "@/server/modules/smart-entry/service";

export const GET = userApi({}, ({ user }) => smartStatus(user));
