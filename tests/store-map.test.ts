import { describe, expect, it } from "vitest";
import { buildStoreMap, type StoreMapInput } from "@/server/modules/accounts/store-map";

const key = (id: number, ownerId: number | null, extra: Partial<StoreMapInput["keys"][number]> = {}) =>
  ({ id, label: `Khóa ${id}`, hint: `…k${id}`, useCount: 0, ownerId, isActive: true, status: "ok" as const, cooldownUntil: null, ...extra });
const base: StoreMapInput = {
  sharedDb: "may-chu/so_chung",
  sharedCloud: "anh-chung",
  users: [
    { id: 1, name: "An", email: "an@test.local", username: null, store: null },
    { id: 2, name: "Bình", email: null, username: "binh", store: { dbUrl: "da-ma-hoa", dbLabel: "may-chu/so_binh", cloudName: "anh-binh" } },
    { id: 3, name: "Chi", email: "chi@test.local", username: null, store: { dbUrl: null, dbLabel: null, cloudName: "anh-binh" } },
  ],
  pending: [{ id: 9, account: "khach@test.local", dbLabel: "may-chu/so_khach", cloudName: null }],
  keys: [key(1, null), key(2, null, { isActive: false }), key(3, 2), key(4, 77)],
};

describe("sơ đồ kho", () => {
  const map = buildStoreMap(base);
  const account = (name: string) => map.accounts.find((a) => a.name === name)!;
  const node = (nodes: { id: string; name: string; label: string }[], id: string) => nodes.find((n) => n.id === id)!;
  const keyNames = (name: string) => account(name).ai.map((id) => node(map.keys, id).name);

  it("tài khoản chưa gán gì thì dùng DB 1, Ảnh 1 và mọi khóa chung", () => {
    const an = account("An");
    expect(node(map.databases, an.db)).toMatchObject({ name: "DB 1", label: "may-chu/so_chung", shared: true });
    expect(node(map.images, an.images)).toMatchObject({ name: "Ảnh 1", label: "anh-chung" });
    expect(keyNames("An")).toEqual(["Key 1", "Key 2"]);
  });

  it("tài khoản có kho riêng và khóa riêng thì nối tới đúng kho đó, chỉ dùng khóa riêng", () => {
    const binh = account("Bình");
    expect(binh.handle).toBe("@binh");
    expect(node(map.databases, binh.db)).toMatchObject({ name: "DB 2", label: "may-chu/so_binh", shared: false });
    expect(node(map.images, binh.images)).toMatchObject({ name: "Ảnh 2", label: "anh-binh" });
    expect(keyNames("Bình")).toEqual(["Key 3"]);
    expect(map.keys[2]).toMatchObject({ label: "Khóa 3", shared: false, accounts: 1, state: "ready" });
  });

  it("hai tài khoản cùng một kho ảnh riêng thì gộp một ô, đếm đủ hai", () => {
    expect(account("Chi").images).toBe(account("Bình").images);
    expect(map.images.find((n) => n.label === "anh-binh")!.accounts).toBe(2);
    expect(node(map.databases, account("Chi").db).name).toBe("DB 1");
  });

  it("người được gán trước cũng có trên sơ đồ, dùng khóa chung", () => {
    const khach = account("khach@test.local");
    expect(khach).toMatchObject({ pending: true, userId: null });
    expect(node(map.databases, khach.db)).toMatchObject({ name: "DB 3", label: "may-chu/so_khach" });
    expect(node(map.images, khach.images).name).toBe("Ảnh 1");
    expect(keyNames("khach@test.local")).toEqual(["Key 1", "Key 2"]);
  });

  it("đếm số tài khoản của kho chung, ghi trạng thái từng khóa, bỏ khóa của tài khoản không còn", () => {
    expect(map.databases[0]).toMatchObject({ shared: true, accounts: 2 });
    expect(map.keys.map((k) => [k.name, k.state, k.accounts])).toEqual([["Key 1", "ready", 3], ["Key 2", "off", 3], ["Key 3", "ready", 1]]);
  });

  it("chưa cài Cloudinary chung thì ô đó không được đánh số, kho ảnh riêng bắt đầu từ Ảnh 1", () => {
    const empty = buildStoreMap({ ...base, sharedCloud: null, keys: [] });
    expect(empty.images[0]).toMatchObject({ missing: true, name: "Chưa có" });
    expect(empty.images[1]).toMatchObject({ name: "Ảnh 1", label: "anh-binh" });
    expect(empty.accounts.every((a) => a.ai.length === 0)).toBe(true);
  });

  it("chưa cài Cloudinary chung mà ai cũng có kho ảnh riêng thì ô kho chung không hiện", () => {
    const own = { dbUrl: null, dbLabel: null, cloudName: "anh-rieng" };
    const allPrivate = buildStoreMap({ ...base, sharedCloud: null, users: base.users.map((u) => ({ ...u, store: own })), pending: [] });
    expect(allPrivate.images).toEqual([expect.objectContaining({ name: "Ảnh 1", label: "anh-rieng", shared: false, accounts: 3 })]);
    expect(buildStoreMap({ ...base, users: base.users.map((u) => ({ ...u, store: own })), pending: [] }).images[0]).toMatchObject({ name: "Ảnh 1", label: "anh-chung", accounts: 0 });
  });
});
