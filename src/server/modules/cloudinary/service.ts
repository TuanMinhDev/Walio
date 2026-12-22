import { z } from "zod";
import type { CloudSetting } from "@/lib/types";
import { db } from "@/server/db";
import { AppError, badRequest } from "@/server/http/errors";
import { currentLedger, type CloudCreds } from "@/server/ledger/context";
import { seal, unseal } from "@/server/secrets";
import { CloudError, destroyImage, parseImageUrl, ping, uploadImage } from "./api";

/** Cloudinary chung do admin nhập ở mục Khóa AI và ảnh: dùng cho sổ nằm ở DB chung và kho riêng chưa có Cloudinary. */
const KEYS = { name: "cloudinary_name", key: "cloudinary_key", secret: "cloudinary_secret" } as const;

export const cloudSchema = z.object({
  cloudName: z.string("Nhập cloud name").trim().min(1, "Nhập cloud name").max(100).regex(/^[a-z0-9_-]+$/i, "Cloud name chỉ gồm chữ, số, - và _"),
  apiKey: z.string("Nhập API key").trim().min(1, "Nhập API key").max(100).regex(/^\d+$/, "API key là một dãy số"),
  /** Bỏ trống khi sửa thì giữ khóa cũ. */
  apiSecret: z.string().trim().max(200).optional(),
});
export type CloudInput = z.infer<typeof cloudSchema>;

export async function sharedCloud(): Promise<CloudCreds | null> {
  const rows = await db.appSetting.findMany({ where: { key: { in: Object.values(KEYS) } } });
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  const cloudName = get(KEYS.name);
  const apiKey = get(KEYS.key);
  const sealed = get(KEYS.secret);
  const apiSecret = sealed && unseal(sealed);
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

export async function getSharedCloudSetting(): Promise<CloudSetting> {
  const cloud = await sharedCloud();
  return cloud && { cloudName: cloud.cloudName, apiKey: cloud.apiKey, hasSecret: true };
}

/** Kiểm thử với Cloudinary rồi mới lưu. Thiếu API secret khi sửa thì dùng lại khóa đã lưu. */
export async function checkCloud(input: CloudInput, previous: CloudCreds | null): Promise<CloudCreds> {
  const apiSecret = input.apiSecret || (previous?.apiKey === input.apiKey ? previous.apiSecret : "");
  if (!apiSecret) throw badRequest("Nhập API secret", "apiSecret");
  const creds = { cloudName: input.cloudName, apiKey: input.apiKey, apiSecret };
  try {
    await ping(creds);
  } catch (error) {
    throw badRequest(error instanceof CloudError ? error.message : "Không kiểm tra được Cloudinary", "apiSecret");
  }
  return creds;
}

export async function saveSharedCloud(adminId: number, input: CloudInput) {
  const creds = await checkCloud(input, await sharedCloud());
  const values = { [KEYS.name]: creds.cloudName, [KEYS.key]: creds.apiKey, [KEYS.secret]: seal(creds.apiSecret) };
  await db.$transaction(
    Object.entries(values).map(([key, value]) =>
      db.appSetting.upsert({ where: { key }, create: { key, value, updatedById: adminId }, update: { value, updatedById: adminId } }),
    ),
  );
  return getSharedCloudSetting();
}

export const removeSharedCloud = () => db.appSetting.deleteMany({ where: { key: { in: Object.values(KEYS) } } });

/** Cloudinary để lưu ảnh của người đang gọi: của kho riêng, không có thì Cloudinary chung. */
export async function cloudForCurrent() {
  return currentLedger().cloud ?? (await sharedCloud());
}

/** receipt: ảnh hóa đơn, lưu được giao dịch không kèm ảnh. moment: ảnh món mua, không có ảnh thì không lưu. */
type PhotoKind = "receipt" | "moment";
const FOLDER: Record<PhotoKind, string> = { receipt: "hoa-don", moment: "anh" };
const WITHOUT_IMAGE: Record<PhotoKind, string> = {
  receipt: " Bỏ chọn lưu kèm ảnh để lưu giao dịch không kèm ảnh.",
  moment: " Bạn thử lại sau.",
};

export async function uploadPhoto(userId: number, image: Blob, kind: PhotoKind) {
  const cloud = await cloudForCurrent();
  if (!cloud) {
    throw badRequest(kind === "receipt" ? "Chưa có Cloudinary để lưu ảnh. Bỏ chọn lưu kèm ảnh, hoặc nhờ admin nhập Cloudinary." : "Chưa có Cloudinary để lưu ảnh, nhờ admin nhập Cloudinary.");
  }
  try {
    return await uploadImage(cloud, image, `so-thu-chi/${FOLDER[kind]}/u${userId}`);
  } catch (error) {
    const reason = error instanceof CloudError ? error.message : "lỗi không rõ";
    throw new AppError(502, `Chưa lưu được ảnh lên Cloudinary (${reason}).${WITHOUT_IMAGE[kind]}`);
  }
}

export const uploadReceipt = (userId: number, image: Blob) => uploadPhoto(userId, image, "receipt");

/** Xóa ảnh (hóa đơn hoặc món mua) khi xóa giao dịch hoặc bỏ ảnh. Lỗi thì chỉ ghi lại, không chặn việc xóa giao dịch. */
export async function removeReceipt(url: string) {
  const parsed = parseImageUrl(url);
  if (!parsed) return;
  const own = currentLedger().cloud;
  const cloud = own?.cloudName === parsed.cloudName ? own : await sharedCloud();
  if (cloud?.cloudName !== parsed.cloudName) return;
  await destroyImage(cloud, parsed.publicId).catch((error) => console.error("Chưa xóa được ảnh trên Cloudinary:", error));
}
