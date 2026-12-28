import { publicApi } from "@/server/http/handler";
import { dailyFromCron } from "@/server/modules/push/daily";

/** Lịch Vercel gọi mỗi tối (vercel.json): nhắc ghi sổ, nợ đến hạn, gói và lượt AI sắp hết hạn. */
export const GET = publicApi({}, ({ req }) => dailyFromCron(req.headers.get("authorization")));

/** Chạy đủ lâu cho nhiều người dùng. */
export const maxDuration = 60;
