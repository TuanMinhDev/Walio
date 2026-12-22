const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
const DEFAULT_DATABASE = "so_thu_chi";

/** Đọc link DB trong DATABASE_URL (.env), dạng mysql://tên:mật-khẩu@máy:cổng/database */
export function dbConfig() {
  const link = process.env.DATABASE_URL?.trim();
  if (!link) throw new Error("Thiếu DATABASE_URL trong .env. Dán link mysql://... của DB vào đó.");

  let url: URL;
  try {
    url = new URL(link);
  } catch {
    throw new Error("DATABASE_URL trong .env không phải một link hợp lệ.");
  }
  if (url.protocol !== "mysql:") throw new Error("DATABASE_URL phải bắt đầu bằng mysql://");

  const host = url.hostname;
  return {
    host,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)) || DEFAULT_DATABASE,
    // DB ngoài máy luôn đi qua kết nối mã hóa và kiểm chứng chỉ máy chủ.
    ...(LOCAL_HOSTS.has(host) ? {} : { ssl: { rejectUnauthorized: true } }),
  };
}

/** Link cho Prisma CLI (migrate), dựng lại từ dbConfig để app và CLI luôn vào cùng một DB. */
export function databaseUrl() {
  const c = dbConfig();
  const auth = `${encodeURIComponent(c.user)}:${encodeURIComponent(c.password)}`;
  const tls = "ssl" in c ? "?sslaccept=strict" : "";
  return `mysql://${auth}@${c.host}:${c.port}/${c.database}${tls}`;
}
