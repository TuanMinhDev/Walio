import { existsSync } from "node:fs";
import { createConnection } from "mariadb";
import { dbConfig } from "./db-config";

const TIMEOUT_MS = 3000;

/** Nói rõ vì sao không vào được MySQL và cần làm gì. */
export function explainDbError(error: unknown) {
  const text = error instanceof Error ? error.message : String(error);
  let config;
  try {
    config = dbConfig();
  } catch (badLink) {
    return (badLink as Error).message;
  }
  const { host, port, database } = config;
  if (text.includes("Unknown database")) return `Chưa có database ${database}. Chạy: npm run db:setup`;
  if (process.env.DATABASE_URL?.trim()) return explainOnline(text, host);
  if (text.includes("Access denied")) return "MySQL từ chối đăng nhập. Kiểm tra DB_USER và DB_PASSWORD trong file .env.";
  const unreachable = /ECONNREFUSED|ENOTFOUND|timeout/i.test(text);
  if (unreachable && existsSync(".mysql/data")) return "MySQL của dự án chưa bật. Chạy: npm run mysql:start";
  if (unreachable) return `Không thấy MySQL ở ${host}:${port}. Kiểm tra MySQL đã bật chưa, hoặc DB_HOST và DB_PORT trong file .env.`;
  return `Không kết nối được MySQL: ${text}`;
}

function explainOnline(text: string, host: string) {
  if (text.includes("Access denied")) return "DB online từ chối đăng nhập. Chép lại link trong trang Connect của DB rồi dán vào DATABASE_URL trong .env.";
  if (/certificate|self.signed|TLS|SSL/i.test(text)) return `Kết nối mã hóa tới ${host} không đạt: ${text}`;
  if (/ECONNREFUSED|ENOTFOUND|EAI_AGAIN|timeout/i.test(text)) return `Không tới được ${host}. Kiểm tra mạng và DATABASE_URL trong .env.`;
  return `Không kết nối được DB online: ${text}`;
}

/** Chạy một lần khi server khởi động. Chỉ báo, không chặn server. */
export async function checkDatabase() {
  try {
    const connection = await createConnection({ ...dbConfig(), allowPublicKeyRetrieval: true, connectTimeout: TIMEOUT_MS });
    await connection.end();
  } catch (error) {
    console.error(`\n✗ ${explainDbError(error)}\n`);
  }
}
