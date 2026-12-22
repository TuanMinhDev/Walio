import type { UserStore } from "@/generated/prisma/client";
import type { MoveSummary, StoreDto } from "@/lib/types";
import { db } from "@/server/db";
import { describeDb } from "@/server/db-config";
import { AppError, badRequest, conflict, notFound } from "@/server/http/errors";
import { clientFor, dropClient, sameDatabase } from "@/server/ledger/clients";
import { moveLedger } from "@/server/ledger/move";
import { applyMigrations } from "@/server/ledger/migrate";
import { forgetPrepared, prepareLedger, syncSystemCategories } from "@/server/ledger/prepare";
import { storeCloud } from "@/server/ledger/resolve";
import { seal, unseal } from "@/server/secrets";
import { checkCloud } from "../cloudinary/service";
import { checkDbUrl, ensureDatabase } from "./database";
import type { StoreInput, StoreUpdate } from "./schema";

const ownerSelect = { id: true, name: true, timezone: true, currency: true } as const;

async function toDtos(stores: UserStore[]): Promise<StoreDto[]> {
  const users = await db.user.findMany({ where: { email: { in: stores.map((s) => s.email) } }, select: { email: true, name: true } });
  return stores.map((s) => ({
    id: s.id,
    email: s.email,
    dbLabel: s.dbLabel,
    cloudName: s.cloudName,
    note: s.note,
    accountName: users.find((u) => u.email === s.email)?.name ?? null,
    createdAt: s.createdAt.toISOString(),
  }));
}

export async function listStores() {
  return toDtos(await db.userStore.findMany({ orderBy: { id: "asc" } }));
}

/** Cloudinary riêng: đủ cả ba ô thì kiểm thử, trống cả ba thì dùng Cloudinary chung. */
async function cloudFields(input: Pick<StoreInput, "cloudName" | "cloudKey" | "cloudSecret">, previous: UserStore | null) {
  const { cloudName, cloudKey, cloudSecret } = input;
  if (!cloudName && !cloudKey && !cloudSecret) return null;
  if (!cloudName) throw badRequest("Nhập cloud name, hoặc để trống cả ba ô Cloudinary", "cloudName");
  if (!cloudKey) throw badRequest("Nhập API key, hoặc để trống cả ba ô Cloudinary", "cloudKey");
  const creds = await checkCloud({ cloudName, apiKey: cloudKey, apiSecret: cloudSecret }, previous && storeCloud(previous));
  return { cloudName: creds.cloudName, cloudKey: creds.apiKey, cloudSecret: seal(creds.apiSecret) };
}

/**
 * Gán kho riêng cho một email: kiểm DB, tạo database và bảng, chuyển sổ người đó đang có ở DB chung sang,
 * rồi mới ghi việc gán. Từ đó mọi yêu cầu của người này đọc ghi ở kho riêng.
 */
export async function createStore(adminId: number, input: StoreInput): Promise<{ store: StoreDto; moved: MoveSummary | null }> {
  if (await db.userStore.findUnique({ where: { email: input.email } })) throw conflict("Email này đã được gán kho", "email");
  checkDbUrl(input.dbUrl);
  if (sameDatabase(input.dbUrl, process.env.DATABASE_URL ?? "")) throw badRequest("Đây là DB chung trong .env. Kho riêng phải là một DB khác.", "dbUrl");
  const cloud = await cloudFields(input, null);
  await ensureDatabase(input.dbUrl);

  const client = clientFor(input.dbUrl);
  const owner = await db.user.findUnique({ where: { email: input.email }, select: ownerSelect });
  let moved: MoveSummary | null = null;
  try {
    if (owner) {
      await prepareLedger(client, input.dbUrl, owner);
      moved = await moveLedger(owner.id, db, client);
    } else {
      await applyMigrations(client);
      await syncSystemCategories(client);
    }
  } catch (error) {
    await dropClient(input.dbUrl);
    forgetPrepared(input.dbUrl);
    if (error instanceof AppError) throw error;
    console.error("Gán kho riêng:", error);
    throw badRequest(`Chưa dựng được kho trong DB này: ${(error as Error).message}`, "dbUrl");
  }
  let store;
  try {
    store = await db.userStore.create({
      data: { email: input.email, dbUrl: seal(input.dbUrl), dbLabel: describeDb(input.dbUrl), note: input.note, createdById: adminId, ...cloud },
    });
  } catch (error) {
    // Chưa ghi được việc gán thì đưa sổ về chỗ cũ, để người dùng không thấy sổ trống.
    if (owner && moved) await moveLedger(owner.id, client, db).catch((back) => console.error("Chưa đưa được sổ về DB chung:", back));
    throw error;
  }
  return { store: (await toDtos([store]))[0], moved };
}

export async function updateStore(id: number, input: StoreUpdate) {
  const store = await db.userStore.findUnique({ where: { id } });
  if (!store) throw notFound("kho");
  const cloud = input.clearCloud
    ? { cloudName: null, cloudKey: null, cloudSecret: null }
    : input.cloudName || input.cloudKey || input.cloudSecret
      ? await cloudFields(input, store)
      : {};
  const updated = await db.userStore.update({ where: { id }, data: { ...cloud, note: input.note } });
  return (await toDtos([updated]))[0];
}

/**
 * Gỡ kho riêng. Mặc định chuyển sổ của người đó về DB chung trước khi gỡ.
 * keep: để dữ liệu lại trong DB riêng (ví dụ DB đó đã hỏng), người đó bắt đầu sổ trống ở DB chung.
 */
export async function removeStore(id: number, keep: boolean): Promise<MoveSummary | null> {
  const store = await db.userStore.findUnique({ where: { id } });
  if (!store) throw notFound("kho");
  const url = unseal(store.dbUrl);
  const owner = await db.user.findUnique({ where: { email: store.email }, select: ownerSelect });
  let moved: MoveSummary | null = null;
  if (!keep && owner) {
    if (!url) throw new AppError(409, "Không giải mã được link DB riêng nên không chuyển dữ liệu về được. Chọn gỡ và để dữ liệu lại.");
    try {
      const client = clientFor(url);
      await prepareLedger(client, url, owner);
      moved = await moveLedger(owner.id, client, db);
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error("Chuyển dữ liệu về DB chung:", error);
      throw new AppError(409, "Chưa chuyển được dữ liệu về DB chung. Kiểm tra DB riêng, hoặc chọn gỡ và để dữ liệu lại.");
    }
  }
  await db.userStore.delete({ where: { id } });
  if (url) {
    forgetPrepared(url);
    await dropClient(url);
  }
  return moved;
}
