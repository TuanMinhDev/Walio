import { badRequest } from "@/server/http/errors";
import { readForm, userApi } from "@/server/http/handler";
import { fileFrom, IMAGE_RULE } from "@/server/modules/smart-entry/files";
import { readReceipt } from "@/server/modules/smart-entry/service";

export const POST = userApi({}, async ({ req, user }) => {
  const image = fileFrom(await readForm(req), "image", IMAGE_RULE);
  if (!image) throw badRequest("Chưa có ảnh hóa đơn", "image");
  return readReceipt(user, image);
});
