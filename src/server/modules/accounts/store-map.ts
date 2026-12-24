import { createHash } from "node:crypto";
import type { AiKey } from "@/generated/prisma/client";
import type { KeyNode, StoreMap, StoreMapAccount, StoreNode } from "@/lib/types";
import { db } from "@/server/db";
import { databaseUrl, describeDb, parseDbUrl } from "@/server/db-config";
import { unseal } from "@/server/secrets";
import { keyState } from "../ai/keys";
import { sharedCloud } from "../cloudinary/service";

/**
 * dbKey: mã của đúng một DB (máy chủ + tài khoản DB + database), để hai cluster TiDB cùng máy chủ cổng và cùng tên database
 * không bị gộp làm một. dbLabel: chữ hiện cho admin. Cả hai rỗng là dùng DB chung.
 */
type DbRef = { dbKey: string | null; dbLabel: string | null };
type UserRow = { id: number; name: string; email: string | null; username: string | null; store: (DbRef & { cloudName: string | null }) | null };
type PendingRow = DbRef & { id: number; account: string; cloudName: string | null };
/** Một dòng của kho DB cấp tự động. Dòng chưa cấp cho ai hiện thành một DB "còn trống". */
type PoolRow = { id: number; dbKey: string; dbLabel: string; note: string; assignedUserId: number | null };
/** Một kho ảnh nhập ở trang Kho ảnh. Chưa ai dùng thì hiện thành kho ảnh "chưa ai dùng". */
type ImageRow = { id: number; cloudName: string; note: string };
type KeyRow = Pick<AiKey, "id" | "label" | "hint" | "useCount" | "ownerId" | "isActive" | "status" | "cooldownUntil">;
export type StoreMapInput = { users: UserRow[]; pending: PendingRow[]; pool?: PoolRow[]; imageStores?: ImageRow[]; keys: KeyRow[]; sharedDb: string; sharedCloud: string | null };

const SHARED_DB = "db:chung";
const SHARED_IMAGES = "anh:chung";
const handleOf = (email: string | null, username: string | null) => email ?? (username ? `@${username}` : "");

/**
 * Dựng sơ đồ "tài khoản nào dùng kho nào" từ dữ liệu đã đọc. Hàm thuần, không đụng DB.
 * Kho được đặt tên theo số thứ tự: DB 1, Ảnh 1 là kho chung, các kho riêng nối tiếp theo thứ tự tài khoản; Key 1, Key 2 theo thứ tự thêm khóa.
 * Kho riêng trùng nhau (cùng dbKey, hoặc cùng cloud name) gộp thành một ô. Kho ảnh chung chưa cài thì không được đánh số,
 * và không ai dùng thì không hiện. DB còn trống trong kho cấp tự động đứng cuối, đánh số tiếp theo.
 */
export function buildStoreMap({ users, pending, pool = [], imageStores = [], keys: keyRows, sharedDb, sharedCloud: cloud }: StoreMapInput): StoreMap {
  const databases = new Map<string, StoreNode>([[SHARED_DB, { id: SHARED_DB, name: "DB 1", label: sharedDb, shared: true, accounts: 0 }]]);
  const images = new Map<string, StoreNode>([[SHARED_IMAGES, { id: SHARED_IMAGES, name: cloud ? "Ảnh 1" : "Chưa có", label: cloud ?? "Chưa cài Cloudinary chung", shared: true, missing: !cloud, accounts: 0 }]]);
  const userIds = new Set(users.map((u) => u.id));
  // Khóa riêng của tài khoản không còn trong danh sách (ví dụ admin) thì bỏ qua.
  const keys: (KeyNode & { ownerId: number | null })[] = keyRows
    .filter((k) => k.ownerId === null || userIds.has(k.ownerId))
    .map((k, i) => ({ id: `key:${k.id}`, name: `Key ${i + 1}`, label: k.label, hint: k.hint, shared: k.ownerId === null, state: keyState(k), useCount: k.useCount, accounts: 0, ownerId: k.ownerId }));

  const nextName = (nodes: Map<string, StoreNode>, title: string) => `${title} ${[...nodes.values()].filter((n) => !n.missing).length + 1}`;
  const attach = (nodes: Map<string, StoreNode>, prefix: string, title: string, key: string | null, label: string | null, sharedId: string) => {
    const id = key ? `${prefix}:${key}` : sharedId;
    if (!nodes.has(id)) nodes.set(id, { id, name: nextName(nodes, title), label: label ?? key!, shared: false, accounts: 0 });
    nodes.get(id)!.accounts++;
    return id;
  };
  const dbOf = (ref: DbRef | null) => attach(databases, "db", "DB", ref?.dbKey ?? null, ref?.dbLabel ?? null, SHARED_DB);
  /** Có khóa riêng thì chỉ dùng khóa riêng, không thì dùng mọi khóa chung. */
  const keysFor = (userId: number | null) => {
    const own = userId === null ? [] : keys.filter((k) => k.ownerId === userId);
    const used = own.length ? own : keys.filter((k) => k.ownerId === null);
    for (const k of used) k.accounts++;
    return used.map((k) => k.id);
  };
  const accounts: StoreMapAccount[] = users.map((u) => ({
    id: `tk:${u.id}`, userId: u.id, name: u.name, handle: handleOf(u.email, u.username), pending: false, ai: keysFor(u.id),
    db: dbOf(u.store),
    images: attach(images, "anh", "Ảnh", u.store?.cloudName ?? null, u.store?.cloudName ?? null, SHARED_IMAGES),
  }));
  for (const p of pending) {
    accounts.push({
      id: `cho:${p.id}`, userId: null, name: p.account.includes("@") || /^[\d+]/.test(p.account) ? p.account : `@${p.account}`, handle: "Chưa đăng ký", pending: true, ai: keysFor(null),
      db: dbOf(p),
      images: attach(images, "anh", "Ảnh", p.cloudName, p.cloudName, SHARED_IMAGES),
    });
  }
  // DB trong kho cấp tự động chưa cấp cho ai: hiện "còn trống" để admin theo dõi đã có người nhận chưa.
  for (const p of pool) {
    const id = `db:${p.dbKey}`;
    if (p.assignedUserId !== null || databases.has(id)) continue;
    databases.set(id, { id, name: nextName(databases, "DB"), label: p.dbLabel, shared: false, accounts: 0, free: true, poolId: p.id, note: p.note });
  }
  // Kho ảnh đã nhập ở trang Kho ảnh mà chưa ai dùng: hiện để chọn cho người dùng. Đang có người dùng thì đã có ô ở trên.
  for (const s of imageStores) {
    const id = `anh:${s.cloudName}`;
    if (images.has(id) || s.cloudName === cloud) continue;
    images.set(id, { id, name: nextName(images, "Ảnh"), label: s.cloudName, shared: false, accounts: 0, free: true, imageId: s.id, note: s.note });
  }
  // Kho ảnh chung chưa cài mà không ai dùng (mọi người đã có kho riêng) thì bỏ khỏi sơ đồ; còn người dùng thì giữ để admin thấy cần cài.
  const imageNodes = [...images.values()].filter((n) => !(n.missing && n.accounts === 0));
  return { accounts, databases: [...databases.values()], images: imageNodes, keys: keys.map(({ id, name, label, hint, shared, state, useCount, accounts: used }) => ({ id, name, label, hint, shared, state, useCount, accounts: used })) };
}

/**
 * Mã và chữ hiện của một DB riêng từ link đã mã hóa. Mã băm từ máy chủ, cổng, tài khoản DB, database nên không lộ link;
 * chữ hiện kèm tài khoản DB vì các cluster TiDB Starter cùng máy chủ, cùng tên database, chỉ khác tài khoản.
 * Link không giải mã được thì dùng nhãn đã lưu.
 */
export function dbRef(sealed: string | null, saved: string | null): DbRef {
  if (!sealed) return { dbKey: null, dbLabel: null };
  try {
    const c = parseDbUrl(unseal(sealed) ?? "");
    const dbKey = createHash("sha256").update(`${c.host.toLowerCase()}:${c.port}|${c.user}|${c.database}`).digest("hex").slice(0, 16);
    return { dbKey, dbLabel: `${c.user}@${c.host}/${c.database}` };
  } catch {
    return { dbKey: `nhan-${saved ?? "loi"}`, dbLabel: saved ?? "Link DB không đọc được" };
  }
}

/** Sơ đồ kho cho màn quản trị. Không trả về link DB, mật khẩu hay khóa: chỉ tên hiển thị và bốn ký tự cuối của khóa. */
export async function getStoreMap(): Promise<StoreMap> {
  const [users, pending, pool, imageStores, keys, cloud] = await Promise.all([
    db.user.findMany({ where: { role: "user" }, orderBy: { id: "asc" }, select: { id: true, name: true, email: true, username: true, store: { select: { dbUrl: true, dbLabel: true, cloudName: true } } } }),
    db.pendingStore.findMany({ orderBy: { id: "asc" }, select: { id: true, account: true, dbUrl: true, dbLabel: true, cloudName: true } }),
    db.storagePool.findMany({ orderBy: { id: "asc" }, select: { id: true, dbUrl: true, dbLabel: true, note: true, assignedUserId: true } }),
    db.imageStore.findMany({ orderBy: { id: "asc" }, select: { id: true, cloudName: true, note: true } }),
    db.aiKey.findMany({ orderBy: { id: "asc" }, select: { id: true, label: true, hint: true, useCount: true, ownerId: true, isActive: true, status: true, cooldownUntil: true } }),
    sharedCloud(),
  ]);
  return buildStoreMap({
    users: users.map(({ store, ...u }) => ({ ...u, store: store && { ...dbRef(store.dbUrl, store.dbLabel), cloudName: store.cloudName } })),
    pending: pending.map(({ dbUrl, dbLabel, ...p }) => ({ ...p, ...dbRef(dbUrl, dbLabel) })),
    pool: pool.map(({ dbUrl, dbLabel, ...p }) => { const ref = dbRef(dbUrl, dbLabel); return { ...p, dbKey: ref.dbKey!, dbLabel: ref.dbLabel! }; }),
    imageStores,
    keys,
    sharedDb: describeDb(databaseUrl()),
    sharedCloud: cloud?.cloudName ?? null,
  });
}
