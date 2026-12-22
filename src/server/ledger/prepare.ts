import type { PrismaClient } from "@/generated/prisma/client";
import { db } from "../db";
import { applyMigrations } from "./migrate";

export type LedgerOwner = { id: number; name: string; timezone: string; currency: string };

/** Mỗi tiến trình chỉ kiểm một lần cho mỗi kho và mỗi người. Lỗi thì quên đi để lần sau thử lại. */
const schemaReady = new Map<string, Promise<unknown>>();
const ownerReady = new Map<string, Promise<unknown>>();

function once(cache: Map<string, Promise<unknown>>, key: string, run: () => Promise<unknown>) {
  let job = cache.get(key);
  if (!job) {
    job = run().catch((error) => {
      cache.delete(key);
      throw error;
    });
    cache.set(key, job);
  }
  return job;
}

/** Chép danh mục mặc định từ DB chính sang kho, giữ nguyên id để giao dịch trỏ đúng khi chuyển qua lại. */
export async function syncSystemCategories(client: PrismaClient) {
  const system = await db.category.findMany({ where: { userId: null }, select: { id: true, name: true, type: true, icon: true } });
  if (system.length) await client.category.createMany({ data: system, skipDuplicates: true });
}

/**
 * Chuẩn bị kho riêng cho một người: đủ bảng, đủ danh mục mặc định, có một dòng tài khoản cùng id
 * để khóa ngoại trỏ được. Dòng này không có email, mật khẩu: đăng nhập luôn ở DB chính.
 */
export async function prepareLedger(client: PrismaClient, key: string, owner: LedgerOwner) {
  await once(schemaReady, key, async () => {
    await applyMigrations(client);
    await syncSystemCategories(client);
  });
  await once(ownerReady, `${key}#${owner.id}`, () =>
    client.user.upsert({
      where: { id: owner.id },
      create: { id: owner.id, name: owner.name, passwordHash: "-", timezone: owner.timezone, currency: owner.currency },
      update: {},
    }),
  );
}

/** Quên kết quả kiểm cũ, ví dụ khi admin gỡ rồi gán lại kho. */
export function forgetPrepared(key: string) {
  schemaReady.delete(key);
  for (const k of ownerReady.keys()) if (k.startsWith(`${key}#`)) ownerReady.delete(k);
}
