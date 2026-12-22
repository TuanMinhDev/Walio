import { createConnection } from "mariadb";
import { jwtSecretProblem } from "./auth/token";
import { dbConfig } from "./db-config";

const TIMEOUT_MS = 5000;

/** Nói rõ vì sao không vào được DB và cần làm gì. */
export function explainDbError(error: unknown) {
  const text = error instanceof Error ? error.message : String(error);
  let config;
  try {
    config = dbConfig();
  } catch (badLink) {
    return (badLink as Error).message;
  }
  const { host, database } = config;
  if (text.includes("Unknown database")) return `Chưa có database ${database}. Chạy: npm run db:setup`;
  if (text.includes("Access denied")) return "DB từ chối đăng nhập. Chép lại link trong trang Connect của DB rồi dán vào DATABASE_URL trong .env.";
  if (/certificate|self.signed|TLS|SSL/i.test(text)) return `Kết nối mã hóa tới ${host} không đạt: ${text}`;
  if (/ECONNREFUSED|ENOTFOUND|EAI_AGAIN|timeout/i.test(text)) return `Không tới được ${host}. Kiểm tra mạng và DATABASE_URL trong .env.`;
  return `Không kết nối được DB: ${text}`;
}

/** Chạy một lần khi server khởi động. Chỉ báo, không chặn server. */
export async function checkDatabase() {
  const secretProblem = jwtSecretProblem();
  if (secretProblem) console.error(`\n✗ ${secretProblem}\n`);
  try {
    const connection = await createConnection({ ...dbConfig(), allowPublicKeyRetrieval: true, connectTimeout: TIMEOUT_MS });
    await connection.end();
  } catch (error) {
    console.error(`\n✗ ${explainDbError(error)}\n`);
  }
}
