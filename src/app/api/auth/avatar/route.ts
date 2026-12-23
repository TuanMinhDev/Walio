import { avatarResponse, setAvatar } from "@/server/auth/avatar";
import { avatarSchema } from "@/server/auth/schema";
import { accountApi } from "@/server/http/handler";

/** Ảnh đại diện tự tải lên của người đang đăng nhập. */
export const GET = accountApi({}, ({ user }) => avatarResponse(user.id));
/** Chọn hình có sẵn, tải ảnh mới, hoặc để app tự chọn theo tuổi và giới tính. */
export const PUT = accountApi({ body: avatarSchema }, ({ user, body }) => setAvatar(user.id, body));
