import type { UserStore } from "@/generated/prisma/client";
import type { CurrentUser } from "@/lib/types";
import { db } from "../db";
import { AppError } from "../http/errors";
import { unseal } from "../secrets";
import { clientFor } from "./clients";
import { MAIN_LEDGER, type CloudCreds, type Ledger } from "./context";
import { prepareLedger } from "./prepare";

type Owner = Pick<CurrentUser, "id" | "email" | "name" | "timezone" | "currency">;

/** Cloudinary riêng của kho, đủ ba thông tin mới tính. */
export function storeCloud(store: Pick<UserStore, "cloudName" | "cloudKey" | "cloudSecret">): CloudCreds | null {
  if (!store.cloudName || !store.cloudKey || !store.cloudSecret) return null;
  const apiSecret = unseal(store.cloudSecret);
  return apiSecret ? { cloudName: store.cloudName, apiKey: store.cloudKey, apiSecret } : null;
}

const unreachable = () =>
  new AppError(503, "Chưa vào được kho dữ liệu riêng của tài khoản này. Bạn báo admin kiểm tra link DB trong mục Kho dữ liệu.");

/** Mở sổ của một kho riêng đã gán. Không vào được thì báo lỗi, không bao giờ ghi nhầm sang DB chung. */
export async function openStore(store: UserStore, owner: Owner): Promise<Ledger> {
  const url = unseal(store.dbUrl);
  if (!url) throw new AppError(503, "Không giải mã được link DB riêng, có thể JWT_SECRET đã đổi. Báo admin nhập lại link trong mục Kho dữ liệu.");
  const client = clientFor(url);
  try {
    await prepareLedger(client, url, owner);
  } catch (error) {
    console.error(`Kho riêng ${store.dbLabel}:`, error);
    throw unreachable();
  }
  return { client, storeId: store.id, cloud: storeCloud(store) };
}

/** Sổ của một người: kho riêng nếu admin đã gán cho email của họ, không thì DB trong .env. */
export async function ledgerFor(owner: Owner): Promise<Ledger> {
  if (!owner.email) return MAIN_LEDGER;
  const store = await db.userStore.findUnique({ where: { email: owner.email } });
  return store ? openStore(store, owner) : MAIN_LEDGER;
}
