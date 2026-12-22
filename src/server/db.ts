import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";
import { dbConfig, type DbConfig } from "./db-config";

/** Tạo một PrismaClient. Dùng cho DB trong .env và cho kho riêng của từng tài khoản. */
export function createPrisma(config: DbConfig, connectionLimit = 20) {
  const adapter = new PrismaMariaDb({
    ...config,
    // DB ở xa (TiDB Singapore, ~45 ms mỗi lượt) giữ kết nối lâu hơn DB trên máy,
    // nên mở nhiều kết nối hơn và cho yêu cầu xếp hàng lâu hơn khi đông, thay vì báo lỗi.
    connectionLimit,
    connectTimeout: 5000,
    acquireTimeout: 15_000,
    // MySQL 8+ dùng caching_sha2_password, kết nối không TLS cần dòng này.
    allowPublicKeyRetrieval: true,
  });
  // Giao dịch DB được chờ kết nối và chạy lâu hơn mức mặc định 2 giây và 5 giây vì lý do trên.
  return new PrismaClient({ adapter, transactionOptions: { maxWait: 15_000, timeout: 20_000 } });
}

// Giữ một kết nối duy nhất khi Next.js nạp lại mã lúc phát triển.
const globalForDb = globalThis as unknown as { db?: PrismaClient };
/** DB trong .env: tài khoản, cài đặt, khóa, và sổ của admin cùng những người không có kho riêng. */
export const db = globalForDb.db ?? createPrisma(dbConfig());
if (process.env.NODE_ENV !== "production") globalForDb.db = db;
