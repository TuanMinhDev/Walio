import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";
import { dbConfig } from "./db-config";

function createClient() {
  const adapter = new PrismaMariaDb({
    ...dbConfig(),
    connectionLimit: 10,
    // DB hỏng thì báo lỗi sớm, đừng để người dùng chờ lâu.
    connectTimeout: 3000,
    acquireTimeout: 4000,
    // MySQL 8+ dùng caching_sha2_password, kết nối không TLS cần dòng này.
    allowPublicKeyRetrieval: true,
  });
  return new PrismaClient({ adapter });
}

// Giữ một kết nối duy nhất khi Next.js nạp lại mã lúc phát triển.
const globalForDb = globalThis as unknown as { db?: PrismaClient };
export const db = globalForDb.db ?? createClient();
if (process.env.NODE_ENV !== "production") globalForDb.db = db;
