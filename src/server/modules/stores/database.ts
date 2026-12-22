import { createConnection } from "mariadb";
import { parseDbUrl } from "@/server/db-config";
import { badRequest } from "@/server/http/errors";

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
