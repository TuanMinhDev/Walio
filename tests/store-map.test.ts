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
  const label = (nodes: { id: string; label: string }[], id: string) => nodes.find((n) => n.id === id)!.label;

  it("tài khoản chưa gán gì thì dùng DB chung, ảnh chung, khóa chung", () => {
    const an = account("An");
    expect(label(map.databases, an.db)).toBe("may-chu/so_chung");
    expect(label(map.images, an.images)).toBe("anh-chung");
    expect(label(map.keyGroups, an.ai)).toBe("Nhóm khóa chung");
  });

  it("tài khoản có kho riêng và khóa riêng thì nối tới đúng kho đó", () => {
    const binh = account("Bình");
    expect(binh.handle).toBe("@binh");
    expect(label(map.databases, binh.db)).toBe("may-chu/so_binh");
    expect(label(map.images, binh.images)).toBe("anh-binh");
    expect(map.keyGroups.find((g) => g.id === binh.ai)).toMatchObject({ label: "Khóa riêng của Bình", shared: false, accounts: 1, keys: [{ id: 3, state: "ready" }] });
  });

  it("hai tài khoản cùng một kho ảnh riêng thì gộp một ô, đếm đủ hai", () => {
    expect(account("Chi").images).toBe(account("Bình").images);
    expect(map.images.find((n) => n.label === "anh-binh")!.accounts).toBe(2);
    expect(label(map.databases, account("Chi").db)).toBe("may-chu/so_chung");
  });

  it("người được gán trước cũng có trên sơ đồ, dùng khóa chung", () => {
    const khach = account("khach@test.local");
    expect(khach).toMatchObject({ pending: true, userId: null });
    expect(label(map.databases, khach.db)).toBe("may-chu/so_khach");
    expect(label(map.images, khach.images)).toBe("anh-chung");
  });

  it("đếm số tài khoản của kho chung và ghi trạng thái từng khóa, bỏ khóa của tài khoản không còn", () => {
    expect(map.databases[0]).toMatchObject({ shared: true, accounts: 2 });
    const shared = map.keyGroups[0];
    expect(shared.accounts).toBe(3);
    expect(shared.keys.map((k) => k.state)).toEqual(["ready", "off"]);
    expect(map.keyGroups.flatMap((g) => g.keys).some((k) => k.id === 4)).toBe(false);
  });

  it("chưa cài Cloudinary chung hoặc chưa có khóa chung thì đánh dấu thiếu", () => {
    const empty = buildStoreMap({ ...base, sharedCloud: null, keys: [] });
    expect(empty.images[0]).toMatchObject({ missing: true, label: "Chưa cài Cloudinary chung" });
    expect(empty.keyGroups[0].missing).toBe(true);
  });
});
