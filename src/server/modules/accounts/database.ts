import { createConnection } from "mariadb";
import { parseDbUrl } from "@/server/db-config";
import { badRequest } from "@/server/http/errors";
import { clientFor, dropClient, sameDatabase } from "@/server/ledger/clients";
import { applyMigrations } from "@/server/ledger/migrate";
import { syncSystemCategories } from "@/server/ledger/prepare";

const RESERVED = new Set(["sys", "mysql", "information_schema", "performance_schema", "metrics_schema", "test"]);

/** Đọc và kiểm link DB riêng. Lỗi thì báo vào ô dbUrl. */
export function checkDbUrl(url: string) {
  let config;
  try {
    config = parseDbUrl(url);
  } catch (error) {
    throw badRequest((error as Error).message, "dbUrl");
  }
  if (RESERVED.has(config.database.toLowerCase())) {
    throw badRequest(`Đừng dùng database ${config.database}. Sửa đuôi link thành /so_thu_chi`, "dbUrl");
  }
  if (!/^[A-Za-z0-9_]+$/.test(config.database)) throw badRequest("Tên database chỉ gồm chữ, số và dấu gạch dưới", "dbUrl");
  return config;
}

/**
 * Xoá sạch database riêng (DROP cả schema) khi không còn ai dùng, để trả cluster trống về kho cấp tự động.
 * checkDbUrl đã chặn các schema hệ thống và chỉ cho tên gồm chữ/số/gạch dưới, nên chèn vào câu lệnh là an toàn.
 * Không đụng được cả cluster TiDB qua kết nối, chỉ xoá được database này.
 */
export async function dropDatabase(url: string) {
  const { database, ...server } = checkDbUrl(url);
  const conn = await createConnection({ ...server, allowPublicKeyRetrieval: true, connectTimeout: 10_000 });
  try {
    await conn.query(`DROP DATABASE IF EXISTS \`${database}\``);
  } finally {
    await conn.end();
  }
}

/** Vào thử máy chủ DB và tạo database nếu chưa có. Lỗi thì nói rõ cho admin. */
export async function ensureDatabase(url: string) {
  const { database, ...server } = checkDbUrl(url);
  try {
    const conn = await createConnection({ ...server, allowPublicKeyRetrieval: true, connectTimeout: 10_000 });
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conn.end();
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    if (text.includes("Access denied")) throw badRequest("DB từ chối đăng nhập: sai tên hoặc mật khẩu trong link", "dbUrl");
    if (/ECONNREFUSED|ENOTFOUND|EAI_AGAIN|timeout/i.test(text)) throw badRequest(`Không tới được máy chủ ${server.host}`, "dbUrl");
    if (/certificate|TLS|SSL/i.test(text)) throw badRequest(`Kết nối mã hóa tới ${server.host} không đạt`, "dbUrl");
    throw badRequest(`Không vào được DB: ${text}`, "dbUrl");
  }
}

/** Vào thử DB, tạo database và bảng sẵn, để lúc người đó đăng ký không còn gì phải dựng. */
export async function prepareDatabase(url: string) {
  checkDbUrl(url);
  if (sameDatabase(url, process.env.DATABASE_URL ?? "")) throw badRequest("Đây là DB chung trong .env. Người chưa gán vốn đã dùng DB này.", "dbUrl");
  await ensureDatabase(url);
  try {
    const client = clientFor(url);
    await applyMigrations(client);
    await syncSystemCategories(client);
  } catch (error) {
    console.error("Gán trước kho riêng:", error);
    await dropClient(url);
    throw badRequest("Chưa dựng được kho trong DB này. Kiểm tra link và quyền tạo bảng của tài khoản DB.", "dbUrl");
  }
}
