import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { parseDbUrl } from "@/server/db-config";
import { clientFor, dropClient, sameDatabase } from "@/server/ledger/clients";
import { dropDatabase } from "@/server/modules/accounts/database";
import { addStoragePool, claimPoolDb, listStoragePool, recycleDbIfEmpty, removeStoragePool } from "@/server/modules/accounts/pool";
import { seal } from "@/server/secrets";
import { newUser } from "./helpers";

/** Một link DB thật dùng được để thử recycle: cùng máy chủ TiDB test nhưng tên database riêng, cố định để dễ dọn. */
const RECYCLE_DB = "recycle_test_pool";
function throwawayUrl() {
  const c = parseDbUrl(process.env.DATABASE_URL!);
  return `mysql://${encodeURIComponent(c.user)}:${encodeURIComponent(c.password)}@${c.host}:${c.port}/${RECYCLE_DB}`;
}

const TEST_PREFIX = "pooltest/";
async function poolRow(name: string, url: string) {
  return db.storagePool.create({ data: { dbUrl: seal(url), dbLabel: TEST_PREFIX + name } });
}
// Dọn dữ liệu test của chính file này (kể cả sót lại từ lần chạy trước), không đụng dòng khác.
const cleanup = () => db.storagePool.deleteMany({ where: { dbLabel: { startsWith: TEST_PREFIX } } });
beforeAll(cleanup);
afterAll(cleanup);
// Dọn database thử recycle, kể cả khi test trước đó lỗi/timeout để nó còn sót lại.
afterAll(async () => {
  try {
    await dropClient(throwawayUrl());
    await dropDatabase(throwawayUrl());
  } catch {
    /* DB thử không tồn tại thì thôi */
  }
});

describe("sameDatabase phân biệt cluster theo user", () => {
  it("khác user là khác DB dù cùng host và tên database", () => {
    const host = "gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000/so_thu_chi";
    const a = `mysql://userA.root:pw@${host}`;
    expect(sameDatabase(a, `mysql://userB.root:pw@${host}`)).toBe(false); // khác cluster
    expect(sameDatabase(a, `mysql://userA.root:pw2@${host}`)).toBe(true); // chỉ đổi mật khẩu
  });
});

describe("kho DB cấp tự động", () => {
  it("người mới nhận DB trống lần lượt; hết thì không nhận", async () => {
    const r1 = await poolRow("db_a", "mysql://a.root:p@h:4000/db_a");
    const r2 = await poolRow("db_b", "mysql://b.root:p@h:4000/db_b");
    const [u1, u2, u3] = await Promise.all([newUser(), newUser(), newUser()]);

    expect(await claimPoolDb(u1)).toBe(true);
    expect(await claimPoolDb(u2)).toBe(true);
    expect(await claimPoolDb(u3)).toBe(false); // hết DB trống

    expect((await db.userStore.findUnique({ where: { userId: u1.id } }))?.dbLabel).toBe(`${TEST_PREFIX}db_a`);
    expect((await db.storagePool.findUnique({ where: { id: r1.id } }))?.assignedUserId).toBe(u1.id);
    expect((await db.storagePool.findUnique({ where: { id: r2.id } }))?.assignedUserId).toBe(u2.id);
    expect(await db.userStore.findUnique({ where: { userId: u3.id } })).toBeNull();

    const row1 = (await listStoragePool()).find((x) => x.id === r1.id);
    expect(row1?.assignedTo?.id).toBe(u1.id);

    await expect(removeStoragePool(r1.id)).rejects.toThrow("đang là DB riêng");
  });

  it("không bỏ DB chung .env vào kho", async () => {
    await expect(addStoragePool(1, { dbUrl: process.env.DATABASE_URL!, note: "" })).rejects.toThrow("DB chung");
  });
});

describe("recycle DB cũ sau khi chuyển người", () => {
  it("còn tài khoản trỏ tới thì giữ nguyên, không xoá", async () => {
    const url = "mysql://keep.root:p@h:4000/db_keep";
    const u = await newUser();
    await db.userStore.create({ data: { userId: u.id, dbUrl: seal(url), dbLabel: `${TEST_PREFIX}keep`, note: "" } });
    expect(await recycleDbIfEmpty(url)).toBe(false); // host giả cũng không bị đụng vì trả về sớm
    await db.userStore.deleteMany({ where: { userId: u.id } });
  });

  it("không bao giờ đụng DB chung .env", async () => {
    expect(await recycleDbIfEmpty(process.env.DATABASE_URL!)).toBe(false);
  });

  it("hết người: xoá sạch, dựng lại và trả dòng kho về còn trống", async () => {
    const url = throwawayUrl();
    const u = await newUser();
    const row = await db.storagePool.create({
      data: { dbUrl: seal(url), dbLabel: `${TEST_PREFIX}recycle`, assignedUserId: u.id, assignedAt: new Date() },
    });
    try {
      expect(await recycleDbIfEmpty(url)).toBe(true);
      expect((await db.storagePool.findUnique({ where: { id: row.id } }))?.assignedUserId).toBeNull();
      // DB được dựng lại sạch: có danh mục hệ thống.
      expect(await clientFor(url).category.count()).toBeGreaterThan(0);
    } finally {
      await dropClient(url);
      await dropDatabase(url);
    }
  }, 120_000); // dựng lại toàn bộ migration trên DB thật (TiDB Singapore) nên chậm
});
