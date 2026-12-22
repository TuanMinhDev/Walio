import "./load-env";
import { createConnection } from "mariadb";
import { explainDbError } from "../src/server/db-check";
import { dbConfig } from "../src/server/db-config";

/** Tạo database nếu chưa có. Không xóa hay sửa gì đang có. */
async function main() {
  const { database, ...server } = dbConfig();
  if (!/^[A-Za-z0-9_]+$/.test(database)) throw new Error("Tên database chỉ gồm chữ, số và dấu gạch dưới");
  // DB online ở xa, bắt tay mã hóa mất vài trăm ms: chờ lâu hơn mức 1 giây mặc định.
  const conn = await createConnection({ ...server, allowPublicKeyRetrieval: true, connectTimeout: 10_000 });
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.end();
  console.log(`Database ${database} đã sẵn sàng.`);
}

main().catch((e) => {
  console.error(explainDbError(e));
  process.exit(1);
});
