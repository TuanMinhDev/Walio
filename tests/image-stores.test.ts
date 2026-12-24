import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { register } from "@/server/auth/service";
import { db } from "@/server/db";
import { claimImageStore } from "@/server/modules/accounts/image-stores";
import { seal, unseal } from "@/server/secrets";
import { newUser, signUp } from "./helpers";

const PREFIX = "imgtest-";
const addStore = (name: string) =>
  db.imageStore.create({ data: { cloudName: PREFIX + name, cloudKey: "123", cloudSecret: seal(`secret-${name}`) } });
const storeOf = (userId: number) => db.userStore.findUnique({ where: { userId } });

// Kho ảnh còn sót sẽ bị người đăng ký ở file test khác nhận mất, nên dọn trước mỗi test và khi xong.
async function cleanup() {
  await db.pendingStore.deleteMany({ where: { cloudName: { startsWith: PREFIX } } });
  await db.userStore.deleteMany({ where: { cloudName: { startsWith: PREFIX } } });
  await db.imageStore.deleteMany({ where: { cloudName: { startsWith: PREFIX } } });
}
beforeEach(cleanup);
afterAll(cleanup);

describe("tự cấp kho ảnh cho người mới", () => {
  it("mỗi người một kho theo thứ tự, hết kho thì dùng kho chung", async () => {
    await addStore("a");
    await addStore("b");
    const [u1, u2, u3] = [await newUser(), await newUser(), await newUser()];
    expect(await claimImageStore(u1)).toBe(true);
    expect(await claimImageStore(u2)).toBe(true);
    expect(await claimImageStore(u3)).toBe(false);

    const s1 = await storeOf(u1.id);
    expect(s1).toMatchObject({ cloudName: `${PREFIX}a`, cloudKey: "123", dbUrl: null });
    expect(unseal(s1!.cloudSecret!)).toBe("secret-a");
    expect((await storeOf(u2.id))?.cloudName).toBe(`${PREFIX}b`);
    expect(await storeOf(u3.id)).toBeNull();
  });

  it("đã có DB riêng thì chỉ thêm kho ảnh, giữ nguyên DB; gọi lại không đổi kho", async () => {
    await addStore("a");
    await addStore("b");
    const user = await newUser();
    const dbUrl = seal("mysql://x.root:p@h:4000/db_x");
    await db.userStore.create({ data: { userId: user.id, dbUrl, dbLabel: "h/db_x" } });
    expect(await claimImageStore(user)).toBe(true);
    expect(await storeOf(user.id)).toMatchObject({ dbUrl, dbLabel: "h/db_x", cloudName: `${PREFIX}a` });
    expect(await claimImageStore(user)).toBe(false);
    expect((await storeOf(user.id))?.cloudName).toBe(`${PREFIX}a`);
  });

  it("bỏ qua kho đang giữ cho người được gán trước", async () => {
    await addStore("a");
    await db.pendingStore.create({ data: { account: `${PREFIX}${Date.now()}@test.local`, cloudName: `${PREFIX}a`, cloudKey: "123", cloudSecret: seal("s") } });
    expect(await claimImageStore(await newUser())).toBe(false);
  });

  it("đăng ký xong là có kho ảnh riêng", async () => {
    await addStore("a");
    const { id } = await register(signUp());
    try {
      expect((await storeOf(id))?.cloudName).toBe(`${PREFIX}a`);
    } finally {
      await db.user.delete({ where: { id } });
    }
  });
});
