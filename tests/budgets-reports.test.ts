import { expect, it } from "vitest";
import { copyFromPreviousMonth, getBudgetMonth, saveBudgetMonth } from "@/server/modules/budgets/service";
import { getSeries, weeksOfMonth } from "@/server/modules/reports/series";
import { getMonthReport, getOverview } from "@/server/modules/reports/service";
import { newLedger } from "./helpers";

const TODAY = "2026-12-21";

it("ngân sách: tổng danh mục, tổng tự đặt, trạng thái vượt", async () => {
  const l = await newLedger();
  await l.spend(90_000, "2026-12-01", l.food);
  await l.spend(130_000, "2026-12-31" > TODAY ? "2026-12-20" : "2026-12-31", l.shop);
  await l.spend(999_000, "2026-11-30", l.food);
  const items = [{ categoryId: l.food, limit: 100_000 }, { categoryId: l.shop, limit: 120_000 }];
  await saveBudgetMonth(l.user.id, { month: "2026-12", total: null, items });
  const budget = await getBudgetMonth(l.user.id, "2026-12", TODAY);
  expect([budget.limit, budget.spent, budget.status, budget.daysLeft]).toEqual([220_000, 220_000, "full", 10]);
  const status = (id: number) => budget.items.find((i) => i.categoryId === id)?.status;
  expect([status(l.food), status(l.shop)]).toEqual(["near", "over"]);

  await saveBudgetMonth(l.user.id, { month: "2026-12", total: 500_000, items: [] });
  const next = await getBudgetMonth(l.user.id, "2026-12", TODAY);
  expect([next.limit, next.explicitTotal, next.status]).toEqual([500_000, 500_000, "ok"]);
});

it("chép ngân sách tháng trước, không ghi đè tháng đã đặt", async () => {
  const l = await newLedger();
  await expect(copyFromPreviousMonth(l.user.id, "2026-12")).rejects.toThrow("Tháng trước chưa đặt");
  await saveBudgetMonth(l.user.id, { month: "2026-11", total: 300_000, items: [{ categoryId: l.food, limit: 50_000 }] });
  await copyFromPreviousMonth(l.user.id, "2026-12");
  expect((await getBudgetMonth(l.user.id, "2026-12", TODAY)).explicitTotal).toBe(300_000);
  await expect(copyFromPreviousMonth(l.user.id, "2026-12")).rejects.toThrow("đã có ngân sách");
});

it("tổng quan: chi cộng dồn và so với tháng trước", async () => {
  const l = await newLedger();
  await l.spend(100_000, "2026-11-30");
  await l.spend(10_000, "2026-12-01");
  await l.spend(20_000, "2026-12-03");
  const o = await getOverview(l.user.id, "2026-12", TODAY);
  expect(o.cumulative.current.slice(0, 4)).toEqual([10_000, 10_000, 30_000, 30_000]);
  expect([o.cumulative.current.length, o.cumulative.previous.length, o.cumulative.previous[29]]).toEqual([21, 30, 100_000]);
  expect(o.previousExpense).toBe(100_000);
});

it("báo cáo theo ngày, tuần, tháng, năm cùng ra một tổng", async () => {
  const l = await newLedger();
  await l.spend(10_000, "2026-12-01");
  await l.spend(20_000, "2026-12-07");
  await l.spend(40_000, "2026-12-20");
  await l.earn(90_000, "2026-12-05");
  await l.move(500_000, "2026-12-05");
  const total = async (p: "day" | "week" | "month" | "year") =>
    (await getSeries(l.user.id, p, "2026-12", TODAY)).reduce((s, x) => [s[0] + x.income, s[1] + x.expense], [0, 0]);
  expect(await Promise.all([total("day"), total("week"), total("month"), total("year")])).toEqual(Array(4).fill([90_000, 70_000]));
});

it("tuần bắt đầu từ thứ hai", () => {
  expect(weeksOfMonth("2026-12").map((w) => `${w.from}-${w.to}`)).toEqual(["1-6", "7-13", "14-20", "21-27", "28-31"]);
});

it("báo cáo tháng so danh mục với tháng trước", async () => {
  const l = await newLedger();
  await l.spend(40_000, "2026-11-10", l.shop);
  await l.spend(80_000, "2026-12-10", l.shop);
  await l.spend(5_000, "2026-12-11", l.food);
  const r = await getMonthReport(l.user.id, "2026-12", TODAY);
  expect(r.categories.map((c) => [c.name, c.current, c.previous])).toEqual([["Mua", 80_000, 40_000], ["Ăn", 5_000, 0]]);
  expect(r.largest?.amount).toBe(80_000);
});

it("nhiều người lưu ngân sách cùng lúc không ai bị lỗi", async () => {
  const ledgers = await Promise.all(Array.from({ length: 10 }, newLedger));
  const save = (l: (typeof ledgers)[number], total: number) =>
    saveBudgetMonth(l.user.id, { month: "2026-12", total, items: [{ categoryId: l.food, limit: 1000 }, { categoryId: l.shop, limit: 2000 }] });
  for (let round = 1; round <= 5; round++) await Promise.all(ledgers.map((l) => save(l, round * 10_000)));
  const months = await Promise.all(ledgers.map((l) => getBudgetMonth(l.user.id, "2026-12", TODAY)));
  expect(months.map((m) => m.explicitTotal)).toEqual(Array(10).fill(50_000));
});

it("một người lưu cùng lúc từ nhiều thiết bị thì còn đúng một bản đầy đủ", async () => {
  const l = await newLedger();
  await Promise.all([1, 2, 3, 4, 5].map((n) => saveBudgetMonth(l.user.id, { month: "2026-12", total: n * 1000, items: [{ categoryId: l.food, limit: n * 100 }] })));
  const { explicitTotal, items } = await getBudgetMonth(l.user.id, "2026-12", TODAY);
  expect(items.find((i) => i.categoryId === l.food)?.limit).toBe(explicitTotal! / 10);
});
