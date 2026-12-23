import { afterEach, describe, expect, it, vi } from "vitest";
import { newLedger } from "./helpers";
import { db } from "@/server/db";
import { withLedger } from "@/server/ledger/context";
import { imageVariant } from "@/server/modules/cloudinary/api";
import { momentSchema } from "@/server/modules/photos/schema";
import { listPhotoMonth, recentPhotos, removePhoto, saveMoment } from "@/server/modules/photos/service";
import { saveSmart } from "@/server/modules/smart-entry/service";
import { createTransactions } from "@/server/modules/transactions/service";

const URL_OF = (name: string) => `https://res.cloudinary.com/thu/image/upload/v1/so-thu-chi/anh/${name}.jpg`;
/** Kho có Cloudinary riêng giả, để không đụng Cloudinary chung mà các test khác có thể đọc. */
const WITH_CLOUD = { client: db, storeId: null, keyOwner: null, cloud: { cloudName: "thu", apiKey: "123", apiSecret: "bi-mat" } };
const image = () => new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });

afterEach(() => vi.unstubAllGlobals());

describe("ảnh theo ngày", () => {
  it("link ảnh nhỏ chèn phép đổi cỡ của Cloudinary, link lạ giữ nguyên", () => {
    expect(imageVariant(URL_OF("a"), "c_fill,w_240,h_240")).toBe("https://res.cloudinary.com/thu/image/upload/c_fill,w_240,h_240,q_auto,f_auto/v1/so-thu-chi/anh/a.jpg");
    expect(imageVariant("https://example.com/a.jpg", "c_fill,w_240")).toBe("https://example.com/a.jpg");
  });

  it("chỉ lấy giao dịch có ảnh, gom theo ngày, mới nhất trước, phân biệt hóa đơn và món", async () => {
    const { user, bank, food, spend } = await newLedger();
    const base = { type: "expense" as const, note: "", walletId: bank, categoryId: food };
    await createTransactions(user, [{ ...base, amount: 30_000, date: "2026-11-03" }], { source: "manual", attachmentUrl: URL_OF("pho") });
    await createTransactions(user, [{ ...base, amount: 120_000, date: "2026-11-03" }], { source: "ocr", attachmentUrl: URL_OF("hoa-don") });
    await createTransactions(user, [{ ...base, amount: 45_000, date: "2026-11-20" }], { source: "manual", attachmentUrl: URL_OF("tra-sua") });
    await createTransactions(user, [{ ...base, amount: 9_000, date: "2026-10-31" }], { source: "manual", attachmentUrl: URL_OF("thang-truoc") });
    await spend(70_000, "2026-11-03");

    const month = await listPhotoMonth(user.id, "2026-11");
    expect(month.count).toBe(3);
    expect(month.spent).toBe(195_000);
    expect(month.days.map((d) => d.date)).toEqual(["2026-11-20", "2026-11-03"]);
    const third = month.days[1].photos;
    expect(third.map((p) => p.kind)).toEqual(["receipt", "moment"]);
    expect(third[0].thumb).toContain("/upload/c_fill,w_240,h_240,q_auto,f_auto/");
    expect(third[0].large).toContain("/upload/c_limit,w_1280,h_1280,q_auto,f_auto/");

    const recent = await recentPhotos(user.id, 2);
    expect(recent.map((p) => p.amount)).toEqual([45_000, 120_000]);
  });

  it("không thấy ảnh của người khác", async () => {
    const a = await newLedger();
    const b = await newLedger();
    await createTransactions(a.user, [{ type: "expense", amount: 1_000, date: "2026-11-05", note: "", walletId: a.bank, categoryId: a.food }], { attachmentUrl: URL_OF("cua-a") });
    expect((await listPhotoMonth(b.user.id, "2026-11")).count).toBe(0);
    const [photo] = (await listPhotoMonth(a.user.id, "2026-11")).days[0].photos;
    await expect(removePhoto(b.user.id, photo.id)).rejects.toThrow("Không tìm thấy ảnh");
  });

  it("chụp món: dữ liệu sai thì không tải ảnh; đúng thì lưu một khoản chi kèm ảnh; bỏ ảnh thì giữ giao dịch", async () => {
    const { user, bank, food, salary } = await newLedger();
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        calls.push(url);
        const body = url.endsWith("/image/upload") ? { secure_url: URL_OF("mon-moi") } : { result: "ok" };
        return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
      }),
    );
    const input = { type: "expense" as const, amount: 55_000, date: "2026-12-01", note: "Bún chả", walletId: bank, categoryId: food };

    await withLedger(WITH_CLOUD, async () => {
      await expect(saveMoment(user, input, null)).rejects.toThrow("Chụp hoặc chọn một ảnh");
      await expect(saveMoment(user, { ...input, categoryId: salary }, image())).rejects.toThrow("Danh mục không hợp lệ");
      expect(calls).toHaveLength(0);

      const { id } = await saveMoment(user, input, image());
      expect(calls).toEqual(["https://api.cloudinary.com/v1_1/thu/image/upload"]);
      const saved = await db.transaction.findUniqueOrThrow({ where: { id } });
      expect(saved.attachmentUrl).toBe(URL_OF("mon-moi"));
      expect(saved.source).toBe("manual");

      await removePhoto(user.id, id);
      expect(calls[1]).toBe("https://api.cloudinary.com/v1_1/thu/image/destroy");
      expect((await db.transaction.findUniqueOrThrow({ where: { id } })).attachmentUrl).toBeNull();
    });
  });

  it("hóa đơn lưu kèm ảnh thì vào Lưu trữ với nhãn hóa đơn, bỏ tick thì không tải ảnh", async () => {
    const { user, bank, food } = await newLedger();
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        calls.push(url);
        return new Response(JSON.stringify({ secure_url: URL_OF("hoa-don-moi") }), { status: 200, headers: { "Content-Type": "application/json" } });
      }),
    );
    const transactions = [{ type: "expense" as const, amount: 230_000, date: "2026-12-02", note: "Siêu thị", walletId: bank, categoryId: food }];

    await withLedger(WITH_CLOUD, async () => {
      await saveSmart(user, { source: "ocr", keepImage: false, transactions }, image());
      expect(calls).toHaveLength(0);
      await saveSmart(user, { source: "ocr", keepImage: true, transactions }, image());
      expect(calls).toEqual(["https://api.cloudinary.com/v1_1/thu/image/upload"]);
    });
    const month = await listPhotoMonth(user.id, "2026-12");
    expect(month.count).toBe(1);
    expect(month.days[0].photos[0]).toMatchObject({ kind: "receipt", amount: 230_000, note: "Siêu thị" });
  });

  it("không cho gắn ảnh vào chuyển ví", () => {
    const result = momentSchema.safeParse({ type: "transfer", amount: 1_000, date: "2026-12-01", walletId: 1, toWalletId: 2 });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Ảnh chỉ gắn với khoản thu hoặc chi");
  });

  it("chưa có Cloudinary thì báo rõ, không lưu giao dịch", async () => {
    const { user, bank, food } = await newLedger();
    const none = { ...WITH_CLOUD, cloud: null };
    const shared = await db.appSetting.count({ where: { key: "cloudinary_name" } });
    // Máy test đã có Cloudinary chung thì bỏ qua: không xóa cài đặt dùng chung giữa các file test.
    if (shared) return;
    await withLedger(none, () =>
      expect(saveMoment(user, { type: "expense", amount: 1_000, date: "2026-12-01", note: "", walletId: bank, categoryId: food }, image())).rejects.toThrow(
        "Chưa có Cloudinary",
      ),
    );
    expect(await db.transaction.count({ where: { userId: user.id } })).toBe(0);
  });
});
