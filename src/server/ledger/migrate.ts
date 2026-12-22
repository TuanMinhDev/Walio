import { createHash, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { PrismaClient } from "@/generated/prisma/client";

/**
 * Dựng bảng trong kho riêng bằng chính các file migration của Prisma, ghi vào bảng _prisma_migrations
 * giống hệt Prisma (checksum là SHA-256 của file). Sau này chạy prisma migrate deploy lên kho đó vẫn khớp.
 */
type Migration = { name: string; sql: string; checksum: string };

const DIR = path.join(process.cwd(), "prisma", "migrations");
let loaded: Promise<Migration[]> | null = null;

function loadMigrations() {
  loaded ??= (async () => {
    const dirs = (await readdir(DIR, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    return Promise.all(
      dirs.map(async (name) => {
        const sql = await readFile(path.join(DIR, name, "migration.sql"), "utf8");
        return { name, sql, checksum: createHash("sha256").update(sql).digest("hex") };
      }),
    );
  })();
  return loaded;
}

/** File do Prisma sinh: mỗi câu lệnh kết thúc bằng dấu ; ở cuối dòng, chú thích bắt đầu bằng --. */
export function splitStatements(sql: string) {
  return sql
    .split(/;[ \t]*$/m)
    .map((part) => part.split("\n").filter((line) => !line.trim().startsWith("--")).join("\n").trim())
    .filter(Boolean);
}

const HISTORY_TABLE = `CREATE TABLE IF NOT EXISTS _prisma_migrations (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  checksum VARCHAR(64) NOT NULL,
  finished_at DATETIME(3) NULL,
  migration_name VARCHAR(255) NOT NULL,
  logs TEXT NULL,
  rolled_back_at DATETIME(3) NULL,
  started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  applied_steps_count INTEGER UNSIGNED NOT NULL DEFAULT 0
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`;

/** Chạy các migration còn thiếu. Trả về số migration vừa chạy. */
export async function applyMigrations(client: PrismaClient) {
  await client.$executeRawUnsafe(HISTORY_TABLE);
  const rows = await client.$queryRawUnsafe<{ migration_name: string }[]>(
    "SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL",
  );
  const done = new Set(rows.map((r) => r.migration_name));
  let applied = 0;
  for (const migration of await loadMigrations()) {
    if (done.has(migration.name)) continue;
    const id = randomUUID();
    await client.$executeRaw`INSERT INTO _prisma_migrations (id, checksum, migration_name, started_at) VALUES (${id}, ${migration.checksum}, ${migration.name}, NOW(3))`;
    try {
      for (const statement of splitStatements(migration.sql)) await client.$executeRawUnsafe(statement);
    } catch (error) {
      // Bỏ dấu vết dở dang để lần sau chạy lại được. Câu lệnh đã chạy xong thì MySQL không lùi được.
      await client.$executeRaw`DELETE FROM _prisma_migrations WHERE id = ${id}`;
      throw new Error(`Dựng bảng ${migration.name} không xong: ${(error as Error).message}`);
    }
    await client.$executeRaw`UPDATE _prisma_migrations SET finished_at = NOW(3), applied_steps_count = 1 WHERE id = ${id}`;
    applied++;
  }
  return applied;
}
