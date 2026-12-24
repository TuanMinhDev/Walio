import type { UserStore } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { badRequest, notFound } from "@/server/http/errors";
import type { SameAs } from "./schema";

export type StoreRefFields = Pick<UserStore, "dbUrl" | "cloudName" | "cloudKey" | "cloudSecret">;
const NONE: StoreRefFields = { dbUrl: null, cloudName: null, cloudKey: null, cloudSecret: null };

/**
 * Kho admin chọn trong danh sách thay vì dán link hay nhập khóa. Trả về link và khóa (đã mã hóa) của kho đó:
 * - user, pending: đúng DB và Cloudinary mà tài khoản hay dòng gán trước đó đang dùng (null là đang dùng chỗ chung);
 * - pool: một DB trong kho tự cấp; image: một kho ảnh đã nhập ở trang Kho ảnh.
 * want "db" không nhận kho ảnh, want "images" không nhận DB trong kho tự cấp.
 */
export async function storeOf(ref: SameAs, want: "db" | "images"): Promise<StoreRefFields> {
  if (ref.kind === (want === "db" ? "image" : "pool")) throw badRequest(want === "db" ? "Kho này là kho ảnh, không phải DB" : "Kho này là DB, không phải kho ảnh");
  if (ref.kind === "pool") {
    const row = await db.storagePool.findUnique({ where: { id: ref.id }, select: { dbUrl: true } });
    if (!row) throw notFound("DB trong kho");
    return { ...NONE, dbUrl: row.dbUrl };
  }
  if (ref.kind === "image") {
    const row = await db.imageStore.findUnique({ where: { id: ref.id }, select: { cloudName: true, cloudKey: true, cloudSecret: true } });
    if (!row) throw notFound("kho ảnh");
    return { ...NONE, ...row };
  }
  const select = { dbUrl: true, cloudName: true, cloudKey: true, cloudSecret: true } as const;
  const row = ref.kind === "user"
    ? await db.user.findUnique({ where: { id: ref.id }, select: { role: true, store: { select } } })
    : { role: "user", store: await db.pendingStore.findUnique({ where: { id: ref.id }, select }) };
  if (!row || row.role === "admin") throw notFound("kho");
  return row.store ?? NONE;
}
