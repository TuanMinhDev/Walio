import { userApi } from "@/server/http/handler";
import { chatSchema } from "@/server/modules/assistant/schema";
import { chat } from "@/server/modules/assistant/service";

/** Một lượt hỏi trợ lý. Trình duyệt gửi kèm các tin trước đó, máy chủ không lưu. */
export const POST = userApi({ body: chatSchema }, ({ user, body }) => chat(user, body.messages));
