import { describe, expect, it } from "vitest";
import { seal } from "@/server/secrets";
import { buildStoreMap, dbRef, type StoreMapInput } from "@/server/modules/accounts/store-map";

const key = (id: number, ownerId: number | null, extra: Partial<StoreMapInput["keys"][number]> = {}) =>
  ({ id, label: `Khóa ${id}`, hint: `…k${id}`, useCount: 0, ownerId, isActive: true, status: "ok" as const, cooldownUntil: null, ...extra });
const base: StoreMapInput = {
  sharedDb: "may-chu/so_chung",
  sharedCloud: "anh-chung",
  users: [
    { id: 1, name: "An", email: "an@test.local", username: null, store: null },
    { id: 2, name: "Bình", email: null, username: "binh", store: { dbKey: "k-binh", dbLabel: "may-chu/so_binh", cloudName: "anh-binh" } },
    { id: 3, name: "Chi", email: "chi@test.local", username: null, store: { dbKey: null, dbLabel: null, cloudName: "anh-binh" } },
  ],
  pending: [{ id: 9, account: "khach@test.local", dbKey: "k-khach", dbLabel: "may-chu/so_khach", cloudName: null }],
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
    const own = { dbKey: null, dbLabel: null, cloudName: "anh-rieng" };
    const allPrivate = buildStoreMap({ ...base, sharedCloud: null, users: base.users.map((u) => ({ ...u, store: own })), pending: [] });
    expect(allPrivate.images).toEqual([expect.objectContaining({ name: "Ảnh 1", label: "anh-rieng", shared: false, accounts: 3 })]);
    expect(buildStoreMap({ ...base, users: base.users.map((u) => ({ ...u, store: own })), pending: [] }).images[0]).toMatchObject({ name: "Ảnh 1", label: "anh-chung", accounts: 0 });
  });

  it("hai cluster cùng máy chủ, cùng tên database, khác tài khoản DB là hai DB; nhãn kèm tài khoản DB", () => {
    const one = dbRef(seal("mysql://c1.root:mk1@gw.tidb.test:4000/so_thu_chi"), "gw.tidb.test/so_thu_chi");
    const two = dbRef(seal("mysql://c2.root:mk2@gw.tidb.test:4000/so_thu_chi"), "gw.tidb.test/so_thu_chi");
    expect(one.dbKey).not.toBe(two.dbKey);
    expect(dbRef(seal("mysql://c1.root:mat-khau-moi@GW.tidb.test:4000/so_thu_chi"), null).dbKey).toBe(one.dbKey);
    expect(one.dbLabel).toBe("c1.root@gw.tidb.test/so_thu_chi");
    expect(JSON.stringify([one, two])).not.toContain("mk1");
    expect(dbRef(null, null)).toEqual({ dbKey: null, dbLabel: null });
    expect(dbRef("khong-giai-ma-duoc", "nhan-cu").dbLabel).toBe("nhan-cu");

    const users = [
      { id: 1, name: "An", email: null, username: "an", store: { ...one, cloudName: null } },
      { id: 2, name: "Bình", email: null, username: "binh", store: { ...two, cloudName: null } },
    ];
    const map = buildStoreMap({ ...base, users, pending: [] });
    expect(map.databases.map((n) => [n.name, n.accounts])).toEqual([["DB 1", 0], ["DB 2", 1], ["DB 3", 1]]);
  });

  it("DB còn trống trong kho cấp tự động đứng cuối, chưa ai dùng; DB đã cấp thì không hiện thêm ô", () => {
    const pool = [
      { id: 5, dbKey: "k-binh", dbLabel: "may-chu/so_binh", note: "", assignedUserId: 2 },
      { id: 6, dbKey: "k-trong", dbLabel: "may-chu/so_trong", note: "cluster số 2", assignedUserId: null },
    ];
    const map = buildStoreMap({ ...base, pool });
    expect(map.databases.map((n) => n.name)).toEqual(["DB 1", "DB 2", "DB 3", "DB 4"]);
    expect(map.databases[3]).toMatchObject({ label: "may-chu/so_trong", free: true, poolId: 6, note: "cluster số 2", accounts: 0, shared: false });
    expect(map.databases.filter((n) => n.free)).toHaveLength(1);
    expect(map.accounts.some((a) => a.db === map.databases[3].id)).toBe(false);
  });

  it("kho ảnh trong danh sách mà chưa ai dùng đứng cuối; kho đã có người dùng hay trùng kho chung thì không hiện thêm ô", () => {
    const imageStores = [
      { id: 1, cloudName: "anh-binh", note: "" },
      { id: 2, cloudName: "anh-moi", note: "chị Hà" },
      { id: 3, cloudName: "anh-chung", note: "" },
    ];
    const map = buildStoreMap({ ...base, imageStores });
    expect(map.images.map((n) => n.name)).toEqual(["Ảnh 1", "Ảnh 2", "Ảnh 3"]);
    expect(map.images[2]).toMatchObject({ label: "anh-moi", free: true, imageId: 2, note: "chị Hà", accounts: 0, shared: false });
    expect(map.images.filter((n) => n.free)).toHaveLength(1);
  });

  it("người gán trước ghi số điện thoại nguyên, tên đăng nhập thì thêm @", () => {
    const pending = [{ id: 1, account: "0912345678", dbKey: null, dbLabel: null, cloudName: "anh-binh" }, { id: 2, account: "khach", dbKey: null, dbLabel: null, cloudName: "anh-binh" }];
    expect(buildStoreMap({ ...base, pending }).accounts.filter((a) => a.pending).map((a) => a.name)).toEqual(["0912345678", "@khach"]);
  });
});
