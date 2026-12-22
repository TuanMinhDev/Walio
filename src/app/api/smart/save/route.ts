import { badRequest } from "@/server/http/errors";
import { readForm, userApi } from "@/server/http/handler";
import { fileFrom, IMAGE_RULE } from "@/server/modules/smart-entry/files";
import { saveSmartSchema } from "@/server/modules/smart-entry/schema";
import { saveSmart } from "@/server/modules/smart-entry/service";

/** Form gồm data (JSON các giao dịch) và image (ảnh hóa đơn, không bắt buộc). */
export const POST = userApi({}, async ({ req, user }) => {
  const form = await readForm(req);
  let json: unknown;
  try {
    json = JSON.parse(String(form.get("data") ?? ""));
  } catch {
    throw badRequest("Dữ liệu gửi lên không đúng định dạng");
  }
  const parsed = saveSmartSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw badRequest(issue.message, issue.path.join("."));
  }
  return saveSmart(user, parsed.data, fileFrom(form, "image", IMAGE_RULE));
});
