import type { StoragePoolDto } from "@/lib/types";
import { db } from "@/server/db";
import { describeDb } from "@/server/db-config";
import { badRequest, conflict, notFound } from "@/server/http/errors";
import { sameDatabase } from "@/server/ledger/clients";
import { seal, unseal } from "@/server/secrets";
import { prepareDatabase } from "./pending";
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

/**
 * Gọi khi đăng ký nếu không có gán trước: lấy DB trống đầu tiên trong kho làm DB riêng của người mới.
 * Dùng updateMany có điều kiện để hai người đăng ký cùng lúc không nhận trùng một DB.
 */
export async function claimPoolDb(user: { id: number }): Promise<boolean> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const free = await db.storagePool.findFirst({ where: { assignedUserId: null }, orderBy: { id: "asc" } });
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
