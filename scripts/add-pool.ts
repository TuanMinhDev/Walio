import "./load-env";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { db } from "../src/server/db";
import { describeDb } from "../src/server/db-config";
import { addStoragePool } from "../src/server/modules/accounts/pool";
import { storagePoolSchema } from "../src/server/modules/accounts/schema";

/**
 * Thêm một link DB trống vào "Kho DB cấp tự động" trên DB thật.
 * Dán link ngay trong terminal nên mật khẩu không hiện ra và không đi qua khung chat.
 * App sẽ vào thử DB, tạo database + dựng bảng, rồi lưu link đã mã hóa. Dùng: npm run pool:add
 */

/** Nếu link để trống tên database hoặc trỏ vào schema hệ thống thì đổi sang so_thu_chi (app sẽ tự tạo). */
function normalizeDatabase(link: string): string {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return link.trim();
  }
  const database = url.pathname.replace(/^\//, "");
  if (!database || ["sys", "mysql", "information_schema", "performance_schema"].includes(database.toLowerCase())) {
    url.pathname = "/so_thu_chi";
  }
  return url.toString();
}

async function ask() {
  let hidden = false;
  // Khi dán link (có mật khẩu) thì không in ra màn hình.
  const output = new Writable({ write: (chunk, _enc, done) => (hidden ? done() : process.stdout.write(chunk, done)) });
  const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  const lines = rl[Symbol.asyncIterator]();
  const read = async (prompt: string) => {
    process.stdout.write(prompt);
    const line = await lines.next();
    return line.done ? "" : line.value;
  };
  process.stdout.write("Dán link DB dạng mysql://user:mật-khẩu@host:4000/so_thu_chi\n");
  hidden = true;
  const dbUrl = await read("Link DB (không hiện khi dán): ");
  hidden = false;
  process.stdout.write("\n");
  const note = await read("Ghi chú (bỏ trống cũng được): ");
  const label = describeDb(normalizeDatabase(dbUrl));
  const confirm = await read(`Thêm DB "${label}" vào kho? (gõ y để đồng ý): `);
  rl.close();
  return { dbUrl, note, confirm: confirm.trim().toLowerCase() };
}

async function main() {
  const answer = await ask();
  if (answer.confirm !== "y") {
    console.log("Đã hủy, không thêm gì.");
    return;
  }
  const parsed = storagePoolSchema.safeParse({ dbUrl: normalizeDatabase(answer.dbUrl), note: answer.note.trim() });
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  const admin = await db.user.findFirst({ where: { role: "admin" }, orderBy: { id: "asc" }, select: { id: true } });
  if (!admin) throw new Error("Không tìm thấy admin nào trong DB để ghi người thêm. Tạo admin trước bằng: npm run admin");
  console.log("Đang vào thử DB, tạo bảng và danh mục mặc định…");
  const row = await addStoragePool(admin.id, parsed.data);
  console.log(`✓ Đã thêm vào kho: ${row.dbLabel} — đang còn trống, sẽ cấp cho người đăng ký tiếp theo.`);
}

main()
  .catch((error) => {
    console.error(`✗ ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
