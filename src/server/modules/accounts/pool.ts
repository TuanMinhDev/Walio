import type { StoragePoolDto } from "@/lib/types";
import { db } from "@/server/db";
import { describeDb } from "@/server/db-config";
import { badRequest, conflict, notFound } from "@/server/http/errors";
import { dropClient, sameDatabase } from "@/server/ledger/clients";
import { seal, unseal } from "@/server/secrets";
import { dropDatabase, prepareDatabase } from "./database";
import type { StoragePoolInput } from "./schema";

/**
 * Kho DB cấp tự động: admin bỏ sẵn các link DB trống. Người mới đăng ký mà không được gán trước
 * sẽ nhận DB trống đầu tiên trong kho làm DB riêng của mình (mỗi người một DB). Hết DB trống thì
 * người mới dùng DB chung trong .env (chung với admin).
 */

const handleOf = (u: { phone: string | null; email: string | null; username: string | null }) =>
  u.phone ?? u.email ?? (u.username ? `@${u.username}` : "");

export async function listStoragePool(): Promise<StoragePoolDto[]> {
  const rows = await db.storagePool.findMany({ orderBy: { id: "asc" } });
  const ids = rows.map((r) => r.assignedUserId).filter((x): x is number => x !== null);
  const users = ids.length
    ? await db.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, email: true, username: true, phone: true } })
    : [];
  const byId = new Map(users.map((u) => [u.id, u]));
  return rows.map((r) => {
    const u = r.assignedUserId !== null ? byId.get(r.assignedUserId) : undefined;
    return {
      id: r.id,
      dbLabel: r.dbLabel,
      note: r.note,
      createdAt: r.createdAt.toISOString(),
      assignedTo: u ? { id: u.id, name: u.name, handle: handleOf(u) } : null,
    };
  });
}

/** Link DB này đã nằm trong kho, hoặc đang là DB riêng của một tài khoản chưa? Tránh hai người chung một DB. */
async function alreadyUsed(url: string): Promise<boolean> {
  const [pool, stores] = await Promise.all([
    db.storagePool.findMany({ select: { dbUrl: true } }),
    db.userStore.findMany({ where: { dbUrl: { not: null } }, select: { dbUrl: true } }),
  ]);
  return [...pool, ...stores].some((r) => {
    const link = r.dbUrl && unseal(r.dbUrl);
    return link ? sameDatabase(link, url) : false;
  });
}

export async function addStoragePool(adminId: number, input: StoragePoolInput): Promise<StoragePoolDto> {
  const url = input.dbUrl.trim();
  if (sameDatabase(url, process.env.DATABASE_URL ?? "")) throw badRequest("Đây là DB chung trong .env, không bỏ vào kho cấp riêng được.", "dbUrl");
  if (await alreadyUsed(url)) throw conflict("Link DB này đã có trong kho hoặc đang là DB riêng của một tài khoản.", "dbUrl");
  // Vào thử DB, dựng bảng và danh mục mặc định để lúc cấp cho người mới là dùng được ngay.
  await prepareDatabase(url);
  const row = await db.storagePool.create({ data: { dbUrl: seal(url), dbLabel: describeDb(url), note: input.note, createdById: adminId } });
  return { id: row.id, dbLabel: row.dbLabel, note: row.note, createdAt: row.createdAt.toISOString(), assignedTo: null };
}

export async function removeStoragePool(id: number) {
  const row = await db.storagePool.findUnique({ where: { id } });
  if (!row) throw notFound("link DB");
  if (row.assignedUserId !== null) throw conflict("DB này đang là DB riêng của một tài khoản nên không xóa khỏi kho được.");
  await db.storagePool.delete({ where: { id } });
}

/** Lấy lại link đầy đủ (có mật khẩu) của một dòng trong kho, để admin tự truy vấn DB đó khi cần. */
export async function revealPoolLink(id: number): Promise<string> {
  const row = await db.storagePool.findUnique({ where: { id }, select: { dbUrl: true } });
  const link = row && unseal(row.dbUrl);
  if (!link) throw notFound("link DB");
  return link;
}

/** Link DB riêng của một tài khoản (có mật khẩu), để admin truy vấn khi cần. null nghĩa là đang dùng DB chung. */
export async function revealAccountDbLink(userId: number): Promise<string | null> {
  const store = await db.userStore.findUnique({ where: { userId }, select: { dbUrl: true } });
  return store?.dbUrl ? unseal(store.dbUrl) : null;
}

/** DB này còn tài khoản (user_store) hoặc dòng gán trước (pending_store) nào trỏ tới không? Link lưu đã mã hóa. */
async function stillInUse(url: string): Promise<boolean> {
  const [stores, pendings] = await Promise.all([
    db.userStore.findMany({ where: { dbUrl: { not: null } }, select: { dbUrl: true } }),
    db.pendingStore.findMany({ where: { dbUrl: { not: null } }, select: { dbUrl: true } }),
  ]);
  return [...stores, ...pendings].some((r) => {
    const link = r.dbUrl && unseal(r.dbUrl);
    return link ? sameDatabase(link, url) : false;
  });
}

/**
 * Dọn một DB cũ sau khi đã chuyển người ra khỏi nó. CHỈ chạy khi không còn ai dùng: không user_store,
 * không pending_store nào trỏ tới (so theo sameDatabase: host + user + database), và không phải DB chung .env.
 * Khi trống: ngắt kết nối cũ, XOÁ SẠCH schema, dựng lại sạch, rồi trả cluster trống về kho (còn trống).
 * Trả về true nếu đã recycle; false nếu DB vẫn còn người dùng (giữ nguyên, không đụng gì).
 * GỌI SAU KHI chuyển kho đã chép + đếm khớp dữ liệu và user_store đã đổi sang DB mới.
 */
export async function recycleDbIfEmpty(oldUrl: string): Promise<boolean> {
  const url = oldUrl.trim();
  if (!url) return false;
  // Không bao giờ đụng DB chung trong .env.
  if (sameDatabase(url, process.env.DATABASE_URL ?? "")) return false;
  // Còn bất kỳ tài khoản hay dòng gán trước nào trỏ tới thì giữ nguyên.
  if (await stillInUse(url)) return false;

  // Hết người: ngắt client cũ, xoá sạch schema rồi dựng lại sạch để cấp cho người sau.
  await dropClient(url);
  await dropDatabase(url);
  await prepareDatabase(url);

  // Trả về kho: có sẵn dòng cho DB này thì đặt lại thành còn trống, chưa có thì tạo dòng mới.
  const rows = await db.storagePool.findMany({ select: { id: true, dbUrl: true } });
  const existing = rows.find((r) => sameDatabase(unseal(r.dbUrl) || "", url));
  if (existing) {
    await db.storagePool.update({ where: { id: existing.id }, data: { assignedUserId: null, assignedAt: null } });
  } else {
    await db.storagePool.create({ data: { dbUrl: seal(url), dbLabel: describeDb(url), note: "" } });
  }
  return true;
}

/** Link (đã giải mã) các DB đang gán trước cho người chưa đăng ký. */
async function reservedDbs(): Promise<string[]> {
  const rows = await db.pendingStore.findMany({ where: { dbUrl: { not: null } }, select: { dbUrl: true } });
  return rows.map((r) => unseal(r.dbUrl!)).filter((link): link is string => !!link);
}

/**
 * Admin chọn một DB còn trống của kho cho ai (chuyển sổ, hoặc người gán trước vừa đăng ký) thì DB đó thuộc về người này,
 * không tự cấp cho người đăng ký mới nữa. DB không nằm trong kho, hoặc đã cấp rồi, thì không đổi gì.
 */
export async function assignPoolDb(sealedUrl: string | null, userId: number) {
  const link = sealedUrl && unseal(sealedUrl);
  if (!link) return;
  const rows = await db.storagePool.findMany({ where: { assignedUserId: null }, select: { id: true, dbUrl: true } });
  const ids = rows.filter((r) => sameDatabase(unseal(r.dbUrl) ?? "", link)).map((r) => r.id);
  if (ids.length) await db.storagePool.updateMany({ where: { id: { in: ids }, assignedUserId: null }, data: { assignedUserId: userId, assignedAt: new Date() } });
}

/**
 * Gọi khi đăng ký nếu không có gán trước: lấy DB trống đầu tiên trong kho làm DB riêng của người mới.
 * Dùng updateMany có điều kiện để hai người đăng ký cùng lúc không nhận trùng một DB.
 */
export async function claimPoolDb(user: { id: number }): Promise<boolean> {
  for (let attempt = 0; attempt < 5; attempt++) {
    // DB đang được gán trước cho người chưa đăng ký thì giữ chỗ cho họ, không cấp cho người khác.
    const reserved = await reservedDbs();
    const rows = await db.storagePool.findMany({ where: { assignedUserId: null }, orderBy: { id: "asc" } });
    const free = rows.find((r) => { const link = unseal(r.dbUrl); return !link || !reserved.some((x) => sameDatabase(link, x)); });
    if (!free) return false;
    const { count } = await db.storagePool.updateMany({
      where: { id: free.id, assignedUserId: null },
      data: { assignedUserId: user.id, assignedAt: new Date() },
    });
    if (count === 1) {
      await db.userStore.create({ data: { userId: user.id, dbUrl: free.dbUrl, dbLabel: free.dbLabel, note: free.note, createdById: free.createdById } });
      return true;
    }
  }
  return false;
}
