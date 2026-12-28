import { describe, expect, it } from "vitest";
import { budgetStatus } from "@/lib/budget-status";
import { addMonths, dayStartIn, daysInMonth, daysPassed, formatDayTitle, isRealDate, todayIn } from "@/lib/dates";
import { formatCompact, formatMoney, parseAmount } from "@/lib/money";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { clearFailures, isLimited, recordFailure } from "@/server/auth/rate-limit";
import { transactionSchema } from "@/server/modules/transactions/schema";

describe("tiền", () => {
  it("hiện kiểu Việt Nam", () => {
    expect(formatMoney(8_500_000)).toBe("8.500.000đ");
    expect([8_500_000, 45_000, 500, 0, 1_250_000_000].map(formatCompact)).toEqual(["8,5 tr", "45 nghìn", "500đ", "0đ", "1,3 tỷ"]);
  });
  it("đọc số từ ô nhập", () => {
    expect(parseAmount("1.250.000đ")).toBe(1_250_000);
    expect(parseAmount("abc")).toBe(0);
  });
});

describe("ngày", () => {
  it("0 giờ hôm nay theo múi giờ của người dùng", () => {
    // 23 giờ ngày 28/12 ở Việt Nam (UTC+7) vẫn là ngày 28: 0 giờ là 17 giờ UTC ngày 27.
    expect(dayStartIn("Asia/Ho_Chi_Minh", new Date("2026-12-28T16:00:00Z")).toISOString()).toBe("2026-12-27T17:00:00.000Z");
    // 1 giờ sáng ngày 29 ở Việt Nam là 18 giờ UTC ngày 28: đã sang ngày mới.
    expect(dayStartIn("Asia/Ho_Chi_Minh", new Date("2026-12-28T18:00:00Z")).toISOString()).toBe("2026-12-28T17:00:00.000Z");
    expect(dayStartIn("UTC", new Date("2026-12-28T10:30:00Z")).toISOString()).toBe("2026-12-28T00:00:00.000Z");
  });
  it("lấy hôm nay theo múi giờ người dùng", () => {
    const lateUtc = new Date("2026-12-31T18:00:00Z");
    expect(todayIn("Asia/Ho_Chi_Minh", lateUtc)).toBe("2027-01-01");
    expect(todayIn("UTC", lateUtc)).toBe("2026-12-31");
  });
  it("cộng tháng qua năm mới", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });
  it("biết tháng nhuận và ngày không có thật", () => {
    expect(daysInMonth("2028-02")).toBe(29);
    expect(isRealDate("2026-02-30")).toBe(false);
  });
  it("đếm ngày đã qua", () => {
    expect(daysPassed("2026-12", "2026-12-21")).toBe(21);
    expect(daysPassed("2026-11", "2026-12-21")).toBe(30);
    expect(daysPassed("2027-01", "2026-12-21")).toBe(0);
  });
  it("gọi tên ngày", () => {
    expect(formatDayTitle("2026-12-20", "2026-12-21")).toBe("Hôm qua, 20/12");
    expect(formatDayTitle("2026-12-19", "2026-12-21")).toBe("Thứ bảy, 19/12");
  });
});

it("mức ngân sách đổi đúng ở 80% và 100%", () => {
  expect([799, 800, 999, 1000, 1001].map((v) => budgetStatus(v, 1000))).toEqual(["ok", "near", "near", "full", "over"]);
});

it("mật khẩu băm mỗi lần một khác, kiểm tra đúng sai", async () => {
  const [a, b] = await Promise.all([hashPassword("mat-khau-1"), hashPassword("mat-khau-1")]);
  expect(a).not.toBe(b);
  expect(await verifyPassword("mat-khau-1", a)).toBe(true);
  expect(await verifyPassword("mat-khau-2", a)).toBe(false);
});

it("khóa tạm sau 8 lần sai, hết 15 phút thì mở", () => {
  for (let i = 0; i < 8; i++) recordFailure("x", 1000);
  expect(isLimited("x", 2000)).toBe(true);
  expect(isLimited("x", 1000 + 15 * 60_000)).toBe(false);
  clearFailures("x");
});

describe("kiểm dữ liệu giao dịch", () => {
  const base = { type: "expense", amount: 1000, date: "2026-12-01", walletId: 1, categoryId: 1 };
  it.each([
    ["số tiền 0", { ...base, amount: 0 }],
    ["số tiền âm", { ...base, amount: -5 }],
    ["số lẻ", { ...base, amount: 10.5 }],
    ["ngày không có thật", { ...base, date: "2026-13-01" }],
    ["thiếu danh mục", { ...base, categoryId: undefined }],
    ["chuyển cùng một ví", { type: "transfer", amount: 1, date: "2026-12-01", walletId: 1, toWalletId: 1 }],
  ])("chặn %s", (_, input) => expect(transactionSchema.safeParse(input).success).toBe(false));
});
