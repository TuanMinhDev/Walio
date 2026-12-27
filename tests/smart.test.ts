import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { splitStatements } from "@/server/ledger/migrate";
import { normalizeDraft, type DraftContext } from "@/server/modules/smart-entry/normalize";
import { parseImageUrl, sign } from "@/server/modules/cloudinary/api";
import { readFileSync } from "node:fs";

const ctx: DraftContext = {
  today: "2026-12-22",
  categories: [
    { id: 1, name: "Ăn uống", type: "expense", parentId: null },
    { id: 8, name: "Khác", type: "expense", parentId: null },
    { id: 9, name: "Lương", type: "income", parentId: null },
    { id: 12, name: "Thu khác", type: "income", parentId: null },
    { id: 1002, name: "Trà sữa", type: "expense", parentId: 1 },
    { id: 1044, name: "Khác", type: "expense", parentId: 8 },
  ],
  wallets: [{ id: 5, name: "Tiền mặt" }, { id: 6, name: "Ngân hàng" }],
};
const raw = { type: "expense" as const, amount: 45000, note: " Ăn trưa ", categoryId: 1, walletId: 6, date: "2026-12-21", icon: "utensils" as string | null };

describe("chuẩn hóa bản nháp AI", () => {
  it("giữ nguyên khi đúng", () => {
    expect(normalizeDraft(raw, ctx)).toEqual({ draft: { ...raw, note: "Ăn trưa" }, dateFixed: false });
  });
  it("giữ hình AI chọn; tên hình lạ hoặc rỗng thì đoán theo ghi chú, không khớp thì để trống", () => {
    expect(normalizeDraft({ ...raw, note: "Ăn phở", icon: "noodles" }, ctx).draft.icon).toBe("noodles");
    expect(normalizeDraft({ ...raw, note: "Đi bida", icon: "khong-co-hinh-nay" }, ctx).draft.icon).toBe("billiards");
    expect(normalizeDraft({ ...raw, note: "Trà sữa", icon: null }, ctx).draft.icon).toBe("bubble-tea");
    expect(normalizeDraft({ ...raw, note: "Chuyển cho mẹ", icon: null }, ctx).draft.icon).toBeNull();
  });
  it("ngày tương lai hoặc sai thì về hôm nay và báo", () => {
    expect(normalizeDraft({ ...raw, date: "2026-12-23" }, ctx)).toMatchObject({ draft: { date: "2026-12-22" }, dateFixed: true });
    expect(normalizeDraft({ ...raw, date: "2026-02-30" }, ctx).dateFixed).toBe(true);
    expect(normalizeDraft({ ...raw, date: null }, ctx).dateFixed).toBe(true);
  });
  it("giữ danh mục phụ AI chọn; danh mục lạ thì về danh mục chính Khác, không lấy danh mục phụ trùng tên", () => {
    expect(normalizeDraft({ ...raw, categoryId: 1002 }, ctx).draft.categoryId).toBe(1002);
    expect(normalizeDraft({ ...raw, categoryId: 777 }, ctx).draft.categoryId).toBe(8);
  });
  it("danh mục sai loại thì lấy danh mục Khác của đúng loại", () => {
    expect(normalizeDraft({ ...raw, categoryId: 9 }, ctx).draft.categoryId).toBe(8);
    expect(normalizeDraft({ ...raw, type: "income", categoryId: 1 }, ctx).draft.categoryId).toBe(12);
  });
  it("không nhắc ví hay ví lạ thì để trống cho người dùng chọn; chỉ có một ví thì lấy luôn", () => {
    expect(normalizeDraft({ ...raw, walletId: null }, ctx).draft.walletId).toBeNull();
    expect(normalizeDraft({ ...raw, walletId: 99 }, ctx).draft.walletId).toBeNull();
    expect(normalizeDraft({ ...raw, walletId: null }, { ...ctx, wallets: [{ id: 5, name: "Tiền mặt" }] }).draft.walletId).toBe(5);
  });
  it("số tiền làm tròn, không âm, không vượt trần", () => {
    expect(normalizeDraft({ ...raw, amount: 1234.6 }, ctx).draft.amount).toBe(1235);
    expect(normalizeDraft({ ...raw, amount: -5 }, ctx).draft.amount).toBe(0);
    expect(normalizeDraft({ ...raw, amount: 1e15 }, ctx).draft.amount).toBe(999_999_999_999);
  });
  it("cộng trừ ngày qua đầu tháng, đầu năm", () => {
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  });
});

describe("dựng bảng cho kho riêng", () => {
  it("tách đúng số câu lệnh trong file migration", () => {
    const sql = readFileSync("prisma/migrations/20261222100000_stores_ai_username/migration.sql", "utf8");
    const statements = splitStatements(sql);
    expect(statements).toHaveLength(7);
    expect(statements.every((s) => !s.startsWith("--") && !s.endsWith(";"))).toBe(true);
  });
});

describe("Cloudinary", () => {
  it("ký theo đúng ví dụ trong tài liệu Cloudinary", () => {
    // Ví dụ ở cloudinary.com/documentation/authentication_signatures
    expect(sign({ eager: "w_400,h_300,c_pad|w_260,h_200,c_crop", public_id: "sample_image", timestamp: "1315060510" }, "abcd")).toBe(
      "bfd09f95f331f558cbd1320e67aa8d488770583e",
    );
  });
  it("đọc public id từ link ảnh", () => {
    expect(parseImageUrl("https://res.cloudinary.com/demo/image/upload/v1712/so-thu-chi/hoa-don/u7/abc123.jpg")).toEqual({
      cloudName: "demo",
      publicId: "so-thu-chi/hoa-don/u7/abc123",
    });
    expect(parseImageUrl("https://example.com/a.jpg")).toBeNull();
  });
});
