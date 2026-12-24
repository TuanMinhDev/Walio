import { describe, expect, it } from "vitest";
import { overviewNotices } from "@/features/overview/notices";
import type { BudgetMonth } from "@/lib/types";
import { transactionQuerySchema } from "@/server/modules/transactions/schema";
import { listTransactions } from "@/server/modules/transactions/service";
import { newLedger } from "./helpers";

describe("lọc giao dịch theo khoảng ngày", () => {
  it("tính cả hai đầu, đặt một đầu cũng được, không lẫn sổ người khác", async () => {
    const [l, other] = await Promise.all([newLedger(), newLedger()]);
    for (const day of ["2026-11-30", "2026-12-01", "2026-12-05", "2026-12-10"]) await l.spend(1000, day);
    await other.spend(1000, "2026-12-05");
    const total = async (range: { from?: string; to?: string; month?: string }) => (await listTransactions(l.user.id, { limit: 50, ...range })).total;
    expect(await total({ from: "2026-12-01", to: "2026-12-05" })).toBe(2);
    expect(await total({ from: "2026-12-05", to: "2026-12-05" })).toBe(1);
    expect(await total({ from: "2026-12-02" })).toBe(2);
    expect(await total({ to: "2026-11-30" })).toBe(1);
    expect(await total({ from: "2026-12-06", to: "2026-12-09" })).toBe(0);
    // Dùng cùng tháng thì lấy phần giao nhau.
    expect(await total({ month: "2026-12", to: "2026-12-05" })).toBe(2);
  });
  it("ngày sai bị từ chối, để trống thì coi như không lọc", () => {
    expect(transactionQuerySchema.parse({ from: "", to: "" })).toMatchObject({ limit: 40 });
    expect(transactionQuerySchema.parse({ from: "2026-12-01" }).from).toBe("2026-12-01");
    expect(transactionQuerySchema.safeParse({ from: "2026-02-30" }).success).toBe(false);
    expect(transactionQuerySchema.safeParse({ to: "01/12/2026" }).success).toBe(false);
  });
});

describe("thông báo ở Tổng quan", () => {
  const budget: BudgetMonth = { month: "2026-12", explicitTotal: null, limit: 1000, spent: 900, status: "near", daysLeft: 9, daysPassed: 22, daysInMonth: 31,
    items: [{ categoryId: 1, name: "Mua sắm", icon: "tag", memberIds: [1], spent: 600, limit: 500, status: "over" }, { categoryId: 2, name: "Ăn", icon: "utensils", memberIds: [2], spent: 300, limit: 500, status: "ok" }] };
  it("vượt ngân sách đứng trước sắp hết, chưa ghi hôm nay thì nhắc", () => {
    const keys = overviewNotices({ budget, recent: [], today: "2026-12-22" }).map((n) => n.key);
    expect(keys).toEqual(["over-Mua sắm", "near-Cả tháng", "today"]);
  });
  it("đã ghi hôm nay thì không nhắc, chưa đặt ngân sách thì gợi ý đặt", () => {
    const recent = [{ date: "2026-12-22" }] as never;
    expect(overviewNotices({ budget: { ...budget, limit: 0, status: null, items: [] }, recent, today: "2026-12-22" }).map((n) => n.key)).toEqual(["no-budget"]);
  });
});
