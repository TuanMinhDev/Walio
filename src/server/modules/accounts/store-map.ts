import type { AiKey } from "@/generated/prisma/client";
import type { KeyNode, StoreMap, StoreMapAccount, StoreNode } from "@/lib/types";
import { db } from "@/server/db";
import { databaseUrl, describeDb } from "@/server/db-config";
import { keyState } from "../ai/keys";
import { sharedCloud } from "../cloudinary/service";

type UserRow = { id: number; name: string; email: string | null; username: string | null; store: { dbUrl: string | null; dbLabel: string | null; cloudName: string | null } | null };
type PendingRow = { id: number; account: string; dbLabel: string | null; cloudName: string | null };
type KeyRow = Pick<AiKey, "id" | "label" | "hint" | "useCount" | "ownerId" | "isActive" | "status" | "cooldownUntil">;
export type StoreMapInput = { users: UserRow[]; pending: PendingRow[]; keys: KeyRow[]; sharedDb: string; sharedCloud: string | null };

const SHARED_DB = "db:chung";
const SHARED_IMAGES = "anh:chung";
const handleOf = (email: string | null, username: string | null) => email ?? (username ? `@${username}` : "");

/**
 * Dựng sơ đồ "tài khoản nào dùng kho nào" từ dữ liệu đã đọc. Hàm thuần, không đụng DB.
 * Kho được đặt tên theo số thứ tự: DB 1, Ảnh 1 là kho chung, các kho riêng nối tiếp theo thứ tự tài khoản; Key 1, Key 2 theo thứ tự thêm khóa.
 * Kho riêng trùng nhau (cùng máy chủ và database, hoặc cùng cloud name) gộp thành một ô. Kho ảnh chung chưa cài thì không được đánh số,
 * và không ai dùng thì không hiện.
 */
export function buildStoreMap({ users, pending, keys: keyRows, sharedDb, sharedCloud: cloud }: StoreMapInput): StoreMap {
  const databases = new Map<string, StoreNode>([[SHARED_DB, { id: SHARED_DB, name: "DB 1", label: sharedDb, shared: true, accounts: 0 }]]);
  const images = new Map<string, StoreNode>([[SHARED_IMAGES, { id: SHARED_IMAGES, name: cloud ? "Ảnh 1" : "Chưa có", label: cloud ?? "Chưa cài Cloudinary chung", shared: true, missing: !cloud, accounts: 0 }]]);
  const userIds = new Set(users.map((u) => u.id));
  // Khóa riêng của tài khoản không còn trong danh sách (ví dụ admin) thì bỏ qua.
  const keys: (KeyNode & { ownerId: number | null })[] = keyRows
    .filter((k) => k.ownerId === null || userIds.has(k.ownerId))
    .map((k, i) => ({ id: `key:${k.id}`, name: `Key ${i + 1}`, label: k.label, hint: k.hint, shared: k.ownerId === null, state: keyState(k), useCount: k.useCount, accounts: 0, ownerId: k.ownerId }));

  const attach = (nodes: Map<string, StoreNode>, prefix: string, title: string, label: string | null, sharedId: string) => {
    const id = label ? `${prefix}:${label}` : sharedId;
    if (!nodes.has(id)) nodes.set(id, { id, name: `${title} ${[...nodes.values()].filter((n) => !n.missing).length + 1}`, label: label!, shared: false, accounts: 0 });
    nodes.get(id)!.accounts++;
    return id;
  };
  /** Có khóa riêng thì chỉ dùng khóa riêng, không thì dùng mọi khóa chung. */
  const keysFor = (userId: number | null) => {
    const own = userId === null ? [] : keys.filter((k) => k.ownerId === userId);
    const used = own.length ? own : keys.filter((k) => k.ownerId === null);
    for (const k of used) k.accounts++;
    return used.map((k) => k.id);
  };
  const accounts: StoreMapAccount[] = users.map((u) => ({
    id: `tk:${u.id}`, userId: u.id, name: u.name, handle: handleOf(u.email, u.username), pending: false, ai: keysFor(u.id),
    db: attach(databases, "db", "DB", u.store?.dbUrl ? u.store.dbLabel : null, SHARED_DB),
    images: attach(images, "anh", "Ảnh", u.store?.cloudName ?? null, SHARED_IMAGES),
  }));
  for (const p of pending) {
    accounts.push({
      id: `cho:${p.id}`, userId: null, name: p.account.includes("@") ? p.account : `@${p.account}`, handle: "Chưa đăng ký", pending: true, ai: keysFor(null),
      db: attach(databases, "db", "DB", p.dbLabel, SHARED_DB),
      images: attach(images, "anh", "Ảnh", p.cloudName, SHARED_IMAGES),
    });
  }
  // Kho ảnh chung chưa cài mà không ai dùng (mọi người đã có kho riêng) thì bỏ khỏi sơ đồ; còn người dùng thì giữ để admin thấy cần cài.
  const imageNodes = [...images.values()].filter((n) => !(n.missing && n.accounts === 0));
  return { accounts, databases: [...databases.values()], images: imageNodes, keys: keys.map(({ id, name, label, hint, shared, state, useCount, accounts: used }) => ({ id, name, label, hint, shared, state, useCount, accounts: used })) };
}

/** Sơ đồ kho cho màn quản trị. Không trả về link DB, mật khẩu hay khóa: chỉ tên hiển thị và bốn ký tự cuối của khóa. */
export async function getStoreMap(): Promise<StoreMap> {
  const [users, pending, keys, cloud] = await Promise.all([
    db.user.findMany({ where: { role: "user" }, orderBy: { id: "asc" }, select: { id: true, name: true, email: true, username: true, store: { select: { dbUrl: true, dbLabel: true, cloudName: true } } } }),
    db.pendingStore.findMany({ orderBy: { id: "asc" }, select: { id: true, account: true, dbLabel: true, cloudName: true } }),
    db.aiKey.findMany({ orderBy: { id: "asc" }, select: { id: true, label: true, hint: true, useCount: true, ownerId: true, isActive: true, status: true, cooldownUntil: true } }),
    sharedCloud(),
  ]);
  return buildStoreMap({ users, pending, keys, sharedDb: describeDb(databaseUrl()), sharedCloud: cloud?.cloudName ?? null });
}
