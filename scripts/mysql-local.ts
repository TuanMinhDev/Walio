import "./load-env";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createConnection } from "mariadb";
import { localDbConfig } from "../src/server/db-config";

/**
 * MySQL riêng của dự án, dữ liệu nằm trong .mysql/, không đụng tới MySQL khác trên máy.
 * Dùng: npm run mysql:start, npm run mysql:stop
 */
const HOME = resolve(".mysql");
const DATA = join(HOME, "data");
// Luôn là MySQL trên máy, kể cả khi .env có DATABASE_URL trỏ tới DB online.
const { host, port, user, password } = localDbConfig();
const quote = (text: string) => `'${text.replace(/[\\']/g, "\\$&")}'`;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

const connect = (as: string) => createConnection({ host, port, user: as, password, allowPublicKeyRetrieval: true, connectTimeout: 1000 });

async function isOurs() {
  try {
    const connection = await connect(user);
    const [row] = await connection.query("SELECT @@datadir AS dir");
    await connection.end();
    return resolve(row.dir) === DATA;
  } catch {
    return false;
  }
}

/** Người dùng của app chỉ có quyền trên database của dự án và database tạm của Prisma. */
function firstRunSql() {
  const who = `${quote(user)}@'localhost'`;
  return [
    `ALTER USER 'root'@'localhost' IDENTIFIED BY ${quote(password)};`,
    `CREATE USER ${who} IDENTIFIED BY ${quote(password)};`,
    `GRANT ALL ON \`so\\_thu\\_chi%\`.* TO ${who};`,
    `GRANT ALL ON \`prisma\\_migrate\\_shadow\\_db%\`.* TO ${who};`,
  ].join("\n");
}

async function start() {
  if (await isOurs()) return console.log(`MySQL của dự án đang chạy ở cổng ${port}.`);
  if (!password || user === "root") throw new Error("Đặt DB_USER (khác root) và DB_PASSWORD trong .env trước.");
  const args = ["--no-defaults", `--datadir=${DATA}`];
  const firstRun = !existsSync(DATA);
  const initFile = join(HOME, "init.sql");
  if (firstRun) {
    mkdirSync(HOME, { recursive: true, mode: 0o700 });
    execFileSync("mysqld", [...args, "--initialize-insecure"], { stdio: "pipe" });
    writeFileSync(initFile, firstRunSql(), { mode: 0o600 });
  }
  const server = spawn("mysqld", [
    ...args, `--port=${port}`, "--bind-address=127.0.0.1", "--mysqlx=OFF",
    `--socket=${join(HOME, "mysql.sock")}`, `--pid-file=${join(HOME, "mysql.pid")}`, `--log-error=${join(HOME, "error.log")}`,
    ...(firstRun ? [`--init-file=${initFile}`] : []),
  ], { detached: true, stdio: "ignore" });
  server.unref();

  for (let i = 0; i < 60; i++) {
    if (await isOurs()) {
      rmSync(initFile, { force: true });
      return console.log(`MySQL của dự án đã chạy ở cổng ${port}.`);
    }
    await sleep(500);
  }
  throw new Error(`MySQL không khởi động được. Xem ${join(HOME, "error.log")}, hoặc kiểm tra cổng ${port} có chương trình khác dùng không.`);
}

async function stop() {
  if (!(await isOurs())) return console.log("MySQL của dự án không chạy.");
  const root = await connect("root");
  await root.query("SHUTDOWN");
  root.destroy();
  while (await isOurs()) await sleep(300);
  console.log("Đã tắt MySQL của dự án. Dữ liệu vẫn giữ trong .mysql/.");
}

const run = { start, stop }[process.argv[2] ?? ""];
if (!run) throw new Error("Dùng: npm run mysql:start hoặc npm run mysql:stop");
run().then(() => process.exit(0), (e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
