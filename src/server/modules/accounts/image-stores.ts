import { db } from "@/server/db";
import { badRequest, conflict, notFound } from "@/server/http/errors";
import { seal } from "@/server/secrets";
import { checkCloud, sharedCloud } from "../cloudinary/service";
import type { ImageStoreInput } from "./schema";

/**
 * Kho ảnh riêng admin nhập ở trang Kho ảnh. Đây là chỗ duy nhất nhập khóa Cloudinary riêng; trang Người dùng chỉ chọn.
 * Kho chưa tài khoản hay dòng gán trước nào dùng là còn trống: người mới đăng ký (chưa được gán trước) nhận kho đó.
 */
export async function addImageStore(adminId: number, input: ImageStoreInput) {
  const shared = await sharedCloud();
  if (shared?.cloudName === input.cloudName) throw badRequest("Đây là kho ảnh chung rồi.", "cloudName");
  if (await db.imageStore.findUnique({ where: { cloudName: input.cloudName } })) throw conflict("Kho ảnh này đã có trong danh sách.", "cloudName");
  const creds = await checkCloud(input, null);
  const row = await db.imageStore.create({
    data: { cloudName: creds.cloudName, cloudKey: creds.apiKey, cloudSecret: seal(creds.apiSecret), note: input.note, createdById: adminId },
  });
  return { id: row.id, cloudName: row.cloudName, note: row.note };
}

/** Bỏ một kho ảnh khỏi danh sách. Còn tài khoản hay dòng gán trước nào dùng thì không bỏ được. Ảnh trên Cloudinary giữ nguyên. */
export async function removeImageStore(id: number) {
  const row = await db.imageStore.findUnique({ where: { id } });
  if (!row) throw notFound("kho ảnh");
  const [users, pending] = await Promise.all([
    db.userStore.count({ where: { cloudName: row.cloudName } }),
    db.pendingStore.count({ where: { cloudName: row.cloudName } }),
  ]);
  if (users + pending) throw conflict("Kho ảnh này đang có người dùng. Chuyển họ sang kho khác trước.");
  await db.imageStore.delete({ where: { id } });
}

/**
 * Gọi khi đăng ký nếu không có gán trước: lấy kho ảnh còn trống đầu tiên (chưa tài khoản hay dòng gán trước nào dùng)
 * làm Cloudinary riêng của người mới. Hết kho trống thì trả về false, người đó dùng Cloudinary chung.
 * Không khóa kho theo một người: admin vẫn cho nhiều người dùng chung một kho được. Hai người đăng ký đúng cùng lúc
 * có thể nhận trùng một kho; chấp nhận vì hiếm và ảnh của mỗi người vẫn tách riêng.
 */
export async function claimImageStore(user: { id: number }): Promise<boolean> {
  const current = await db.userStore.findUnique({ where: { userId: user.id }, select: { cloudName: true } });
  if (current?.cloudName) return false;
  const [stores, users, pending] = await Promise.all([
    db.imageStore.findMany({ orderBy: { id: "asc" } }),
    db.userStore.findMany({ where: { cloudName: { not: null } }, select: { cloudName: true } }),
    db.pendingStore.findMany({ where: { cloudName: { not: null } }, select: { cloudName: true } }),
  ]);
  const used = new Set([...users, ...pending].map((r) => r.cloudName));
  const free = stores.find((s) => !used.has(s.cloudName));
  if (!free) return false;
  // Người mới có thể đã có dòng nơi lưu do vừa nhận DB riêng: chỉ thêm phần ảnh, giữ nguyên phần DB.
  const cloud = { cloudName: free.cloudName, cloudKey: free.cloudKey, cloudSecret: free.cloudSecret };
  await db.userStore.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...cloud, note: free.note, createdById: free.createdById },
    update: cloud,
  });
  return true;
}
