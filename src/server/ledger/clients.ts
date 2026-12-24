import type { PrismaClient } from "@/generated/prisma/client";
import { createPrisma } from "../db";
import { parseDbUrl } from "../db-config";

/** Mỗi kho riêng một PrismaClient, mở lần đầu cần tới rồi giữ lại. Giữ qua lần nạp lại mã khi phát triển. */
const globalForLedgers = globalThis as unknown as { ledgerClients?: Map<string, PrismaClient> };
const clients = (globalForLedgers.ledgerClients ??= new Map());

/** Kho riêng chỉ phục vụ vài người, nên mở ít kết nối hơn DB chính. */
const STORE_CONNECTIONS = 5;

export function clientFor(url: string) {
  let client = clients.get(url);
  if (!client) {
    client = createPrisma(parseDbUrl(url), STORE_CONNECTIONS);
    clients.set(url, client);
  }
  return client;
}

export async function dropClient(url: string) {
  const client = clients.get(url);
  clients.delete(url);
  await client?.$disconnect();
}

/**
 * Hai link trỏ cùng một database trên cùng máy chủ. Link hỏng thì coi là khác.
 * So cả `user`: TiDB Serverless các cluster chung host, chỉ khác tên user (tiền tố cluster),
 * nên bỏ user thì hai cluster khác nhau cùng tên database sẽ bị nhầm là một.
 */
export function sameDatabase(a: string, b: string) {
  try {
    const x = parseDbUrl(a);
    const y = parseDbUrl(b);
    return x.host.toLowerCase() === y.host.toLowerCase() && x.port === y.port && x.user === y.user && x.database === y.database;
  } catch {
    return false;
  }
}
