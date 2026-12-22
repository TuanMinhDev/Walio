import { formJson, readForm, userApi } from "@/server/http/handler";
import { fileFrom, IMAGE_RULE } from "@/server/modules/smart-entry/files";
import { saveSmartSchema } from "@/server/modules/smart-entry/schema";
import { saveSmart } from "@/server/modules/smart-entry/service";

/** Form gồm data (JSON các giao dịch) và image (ảnh hóa đơn, không bắt buộc). */
export const POST = userApi({}, async ({ req, user }) => {
  const form = await readForm(req);
  return saveSmart(user, formJson(form, saveSmartSchema), fileFrom(form, "image", IMAGE_RULE));
});
