const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

/** MySQL trên máy, đọc từ các dòng DB_ trong .env. Tách từng biến để mật khẩu có ký tự lạ (@, #, /) vẫn dùng được. */
export function localDbConfig() {
  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "so_thu_chi",
  };
}

/** DB app dùng: có DATABASE_URL (DB online như TiDB Cloud) thì lấy theo link, không thì MySQL trên máy. */
export function dbConfig() {
  const link = process.env.DATABASE_URL?.trim();
  if (!link) return localDbConfig();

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
    database: decodeURIComponent(url.pathname.slice(1)) || localDbConfig().database,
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
