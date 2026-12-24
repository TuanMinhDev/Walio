import { createConnection } from "mariadb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { parseDbUrl } from "@/server/db-config";
import { dropClient } from "@/server/ledger/clients";
import { assertWritable, withMoveLock } from "@/server/ledger/lock";
import { moveLedger, sameRows } from "@/server/ledger/move";
import { ledgerFor, openStoreDb } from "@/server/ledger/resolve";
import { ensureDatabase } from "@/server/modules/accounts/database";
import { newLedger, newUser } from "./helpers";

const SLOW = 240_000;
const target = new URL(process.env.DATABASE_URL!);
target.pathname += "_khoa";
const URL_KHO = target.toString();
const owner = (id: number) => ({ id, email: null, name: "Test", timezone: "Asia/Ho_Chi_Minh", currency: "VND" });

async function dropTarget() {
  await dropClient(URL_KHO);
  const { database, ...server } = parseDbUrl(URL_KHO);
  const conn = await createConnection({ ...server, allowPublicKeyRetrieval: true });
  await conn.query(`DROP DATABASE IF EXISTS \`${database}\``);
  await conn.end();
}
beforeAll(async () => {
  await dropTarget();
  await ensureDatabase(URL_KHO);
}, SLOW);
afterAll(dropTarget, SLOW);

/** Nơi nhận giả lập: ngay sau khi chép xong thì chạy meanwhile, như người dùng vừa bấm lưu đúng lúc đó. */
function whenCopied(to: PrismaClient, meanwhile: () => Promise<unknown>): PrismaClient {
  let first = true;
  return new Proxy(to, {
    get(client, key) {
      if (key !== "$transaction") return Reflect.get(client, key, client);
      return async (...args: Parameters<PrismaClient["$transaction"]>) => {
        const result = await client.$transaction(...args);
        if (first) {
          first = false;
          await meanwhile();
        }
        return result;
      };
    },
  });
}

describe("khóa ghi khi đang chuyển", () => {
  it("đang chuyển thì xem được, không ghi được; xong hay lỗi đều mở; không chuyển chồng nhau", async () => {
    const user = owner((await newUser()).id);
    await withMoveLock(user.id, async () => {
      const ledger = await ledgerFor(user);
      expect(() => assertWritable(ledger, "GET")).not.toThrow();
      for (const method of ["POST", "PUT", "PATCH", "DELETE"]) expect(() => assertWritable(ledger, method)).toThrow("Đang chuyển dữ liệu");
      await expect(withMoveLock(user.id, async () => 1)).rejects.toThrow("đang được chuyển");
      expect((await ledgerFor(user)).moving).toBe(true);
    });
    expect(() => assertWritable({ client: db, storeId: null, cloud: null, keyOwner: null }, "POST")).not.toThrow();
    expect((await ledgerFor(user)).moving).toBe(false);
    await expect(withMoveLock(user.id, async () => { throw new Error("hỏng"); })).rejects.toThrow("hỏng");
    expect((await ledgerFor(user)).moving).toBe(false);
  });

  it("khóa sót lại do máy chủ dừng giữa chừng thì tự hết hạn", async () => {
    const user = owner((await newUser()).id);
    await db.user.update({ where: { id: user.id }, data: { movingUntil: new Date(Date.now() - 1000) } });
    expect((await ledgerFor(user)).moving).toBe(false);
    expect(await withMoveLock(user.id, async () => "được")).toBe("được");
  });
});

describe("so từng dòng khi chuyển sổ", () => {
  it("lệch số tiền, ngày giờ hay thiếu dòng đều phát hiện; khác thứ tự thì không sao", () => {
    const at = (s: string) => new Date(`2026-12-24T${s}Z`);
    const rows = [{ amount: 5n, updatedAt: at("08:00:00") }, { amount: 7n, updatedAt: at("09:00:00") }];
    expect(sameRows(rows, [rows[1], rows[0]])).toBe(true);
    expect(sameRows(rows, [rows[0], { ...rows[1], amount: 8n }])).toBe(false);
    expect(sameRows(rows, [rows[0], { ...rows[1], updatedAt: at("09:00:00.001") }])).toBe(false);
    expect(sameRows(rows, [rows[0]])).toBe(false);
    expect(sameRows(rows, [rows[0], rows[0]])).toBe(false);
  });

  it("có dòng thêm hoặc sửa đúng lúc chuyển, hoặc ghi lựa chọn lỗi: dừng, sổ cũ còn đủ, bản chép dở bị xóa; chuyển lại thì được", async () => {
    const l = await newLedger();
    const to = await openStoreDb(URL_KHO, owner(l.user.id));
    const { id } = await l.spend(50_000, "2026-12-01");
    const where = { userId: l.user.id };
    const untouched = async (count: number) => {
      expect(await db.transaction.count({ where })).toBe(count);
      expect(await db.wallet.count({ where })).toBe(2);
      expect(await to.transaction.count({ where })).toBe(0);
      expect(await to.wallet.count({ where })).toBe(0);
      expect(await to.category.count({ where })).toBe(0);
    };

    let saved = 0;
    const commit = async () => void saved++;
    await expect(moveLedger(l.user.id, db, whenCopied(to, () => l.spend(7_000, "2026-12-02")), commit)).rejects.toThrow("vừa ghi thêm");
    await untouched(2);
    await expect(moveLedger(l.user.id, db, whenCopied(to, () => db.transaction.update({ where: { id }, data: { amount: 60_000 } })), commit)).rejects.toThrow("vừa ghi thêm");
    await untouched(2);
    expect(saved).toBe(0);
    await expect(moveLedger(l.user.id, db, to, async () => { throw new Error("DB chính lỗi"); })).rejects.toThrow("DB chính lỗi");
    await untouched(2);

    const original = await db.transaction.findUniqueOrThrow({ where: { id } });
    expect(await moveLedger(l.user.id, db, to, commit)).toMatchObject({ wallets: 2, categories: 3, transactions: 2 });
    expect(saved).toBe(1);
    expect(await db.transaction.count({ where })).toBe(0);
    expect(await db.wallet.count({ where })).toBe(0);
    const moved = await to.transaction.findFirstOrThrow({ where: { ...where, amount: 60_000 } });
    expect([moved.createdAt, moved.updatedAt]).toEqual([original.createdAt, original.updatedAt]);
    expect(await to.transaction.count({ where })).toBe(2);
  }, SLOW);
});
