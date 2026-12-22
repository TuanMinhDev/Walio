import type { AiKey } from "@/generated/prisma/client";
import type { KeyGroupNode, StoreMap, StoreMapAccount, StoreNode } from "@/lib/types";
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
const SHARED_KEYS = "ai:chung";
const handleOf = (email: string | null, username: string | null) => email ?? (username ? `@${username}` : "");

/**
 * Dựng sơ đồ "tài khoản nào dùng kho nào" từ dữ liệu đã đọc. Hàm thuần, không đụng DB.
 * Kho chung luôn đứng đầu. Kho riêng trùng tên (cùng máy chủ và database, hoặc cùng cloud name) gộp thành một ô.
 */
export function buildStoreMap({ users, pending, keys, sharedDb, sharedCloud: cloud }: StoreMapInput): StoreMap {
  const databases = new Map<string, StoreNode>([[SHARED_DB, { id: SHARED_DB, label: sharedDb, shared: true, accounts: 0 }]]);
  const images = new Map<string, StoreNode>([[SHARED_IMAGES, { id: SHARED_IMAGES, label: cloud ?? "Chưa cài Cloudinary chung", shared: true, missing: !cloud, accounts: 0 }]]);
  const keyGroups = new Map<string, KeyGroupNode>([[SHARED_KEYS, { id: SHARED_KEYS, label: "Nhóm khóa chung", shared: true, accounts: 0, keys: [] }]]);
  const nameOf = new Map(users.map((u) => [u.id, u.name]));

  for (const key of keys) {
    // Khóa riêng của tài khoản không còn trong danh sách (ví dụ admin) thì bỏ qua.
    if (key.ownerId !== null && !nameOf.has(key.ownerId)) continue;
    const id = key.ownerId === null ? SHARED_KEYS : `ai:${key.ownerId}`;
    if (!keyGroups.has(id)) keyGroups.set(id, { id, label: `Khóa riêng của ${nameOf.get(key.ownerId!)}`, shared: false, accounts: 0, keys: [] });
    keyGroups.get(id)!.keys.push({ id: key.id, label: key.label, hint: key.hint, state: keyState(key), useCount: key.useCount });
  }
  keyGroups.get(SHARED_KEYS)!.missing = !keyGroups.get(SHARED_KEYS)!.keys.length;

  const attach = (nodes: Map<string, StoreNode>, prefix: string, label: string | null, sharedId: string) => {
    const id = label ? `${prefix}:${label}` : sharedId;
    if (!nodes.has(id)) nodes.set(id, { id, label: label!, shared: false, accounts: 0 });
    nodes.get(id)!.accounts++;
    return id;
  };
  const accounts: StoreMapAccount[] = users.map((u) => {
    const ai = keyGroups.has(`ai:${u.id}`) ? `ai:${u.id}` : SHARED_KEYS;
    keyGroups.get(ai)!.accounts++;
    return {
      id: `tk:${u.id}`, userId: u.id, name: u.name, handle: handleOf(u.email, u.username), pending: false, ai,
      db: attach(databases, "db", u.store?.dbUrl ? u.store.dbLabel : null, SHARED_DB),
      images: attach(images, "anh", u.store?.cloudName ?? null, SHARED_IMAGES),
    };
  });
  for (const p of pending) {
    keyGroups.get(SHARED_KEYS)!.accounts++;
    accounts.push({
      id: `cho:${p.id}`, userId: null, name: p.account.includes("@") ? p.account : `@${p.account}`, handle: "Chưa đăng ký", pending: true, ai: SHARED_KEYS,
      db: attach(databases, "db", p.dbLabel, SHARED_DB),
      images: attach(images, "anh", p.cloudName, SHARED_IMAGES),
    });
  }
  return { accounts, databases: [...databases.values()], images: [...images.values()], keyGroups: [...keyGroups.values()] };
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
