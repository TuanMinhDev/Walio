import type { UserStore } from "@/generated/prisma/client";
import type { CurrentUser } from "@/lib/types";
import { db } from "../db";
import { AppError } from "../http/errors";
import { unseal } from "../secrets";
import { clientFor } from "./clients";
import { MAIN_LEDGER, type CloudCreds, type Ledger } from "./context";
import { isMoving } from "./lock";
import { prepareLedger } from "./prepare";

type Owner = Pick<CurrentUser, "id" | "email" | "name" | "timezone" | "currency">;

/** Cloudinary riêng của tài khoản, đủ ba thông tin mới tính. */
export function storeCloud(store: Pick<UserStore, "cloudName" | "cloudKey" | "cloudSecret">): CloudCreds | null {
  if (!store.cloudName || !store.cloudKey || !store.cloudSecret) return null;
  const apiSecret = unseal(store.cloudSecret);
  return apiSecret ? { cloudName: store.cloudName, apiKey: store.cloudKey, apiSecret } : null;
}

const unreachable = () =>
  new AppError(503, "Chưa vào được kho dữ liệu riêng của tài khoản này. Bạn báo admin kiểm tra link DB trong mục Tài khoản.");

/** Link DB riêng đã giải mã. Không giải mã được (JWT_SECRET đã đổi) thì báo lỗi, không bao giờ ghi nhầm sang DB chung. */
export function storeDbUrl(store: Pick<UserStore, "dbUrl">) {
  if (!store.dbUrl) return null;
  const url = unseal(store.dbUrl);
  if (!url) throw new AppError(503, "Không giải mã được link DB riêng, có thể JWT_SECRET đã đổi. Báo admin nhập lại link trong mục Tài khoản.");
  return url;
}

/** Mở DB riêng của một tài khoản. Không vào được thì báo lỗi, không ghi sang DB chung. */
export async function openStoreDb(url: string, owner: Owner) {
  const client = clientFor(url);
  try {
    await prepareLedger(client, url, owner);
  } catch (error) {
    console.error("Kho riêng:", error);
    throw unreachable();
  }
  return client;
}

/**
 * Sổ của một người: DB riêng, Cloudinary riêng và nhóm khóa AI riêng nếu admin đã gán cho tài khoản này,
 * thiếu thứ nào thì dùng thứ chung (DB trong .env, Cloudinary chung, khóa chung).
 */
export async function ledgerFor(owner: Owner): Promise<Ledger> {
  const row = await db.user.findUnique({ where: { id: owner.id }, select: { store: true, movingUntil: true, _count: { select: { ownAiKeys: true } } } });
  const keyOwner = row?._count.ownAiKeys ? owner.id : null;
  const moving = isMoving(row?.movingUntil);
  const store = row?.store;
  if (!store) return { ...MAIN_LEDGER, keyOwner, moving };
  const url = storeDbUrl(store);
  const client = url ? await openStoreDb(url, owner) : db;
  return { client, storeId: url ? store.id : null, cloud: storeCloud(store), keyOwner, moving };
}
