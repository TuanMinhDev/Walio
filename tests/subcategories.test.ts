import { describe, expect, it } from "vitest";
import { newLedger } from "./helpers";
import { categoryTree, mainIds } from "@/lib/category-tree";
import { getBudgetMonth, saveBudgetMonth } from "@/server/modules/budgets/service";
import { createCategory, listCategories, removeCategory, updateCategory } from "@/server/modules/categories/service";
import { compareByCategory, getMonthReport } from "@/server/modules/reports/service";
import { listTransactions } from "@/server/modules/transactions/service";

describe("danh mục phụ", () => {
  it("chỉ một tầng, cùng loại; danh mục còn danh mục phụ thì không làm danh mục phụ và không xóa được", async () => {
    const { user, food, shop, salary } = await newLedger();
    const coffee = (await createCategory(user.id, { name: "Cà phê sáng", type: "expense", icon: "coffee", parentId: food })).id;
    await expect(createCategory(user.id, { name: "Cà phê muối", type: "expense", icon: "coffee", parentId: coffee })).rejects.toThrow("Chỉ chọn được danh mục chính");
    await expect(createCategory(user.id, { name: "Thưởng Tết", type: "income", icon: "gift", parentId: food })).rejects.toThrow("Danh mục chính không hợp lệ");
    await expect(updateCategory(user.id, food, { parentId: shop })).rejects.toThrow("đang có danh mục phụ");
    await expect(updateCategory(user.id, food, { parentId: food })).rejects.toThrow("chính nó");
    await expect(updateCategory(user.id, salary, { parentId: food })).rejects.toThrow("Danh mục chính không hợp lệ");
    await expect(removeCategory(user.id, food)).rejects.toThrow("còn danh mục phụ");

    // Chuyển danh mục phụ sang danh mục chính khác, rồi về làm danh mục chính.
    await updateCategory(user.id, coffee, { parentId: shop });
    expect((await listCategories(user.id)).find((c) => c.id === coffee)).toMatchObject({ parentId: shop, isSystem: false });
    await updateCategory(user.id, coffee, { parentId: null });
    expect((await listCategories(user.id)).find((c) => c.id === coffee)?.parentId).toBeNull();
    await updateCategory(user.id, coffee, { parentId: food });
    await removeCategory(user.id, coffee);
    await removeCategory(user.id, food);
  });

  it("lọc và tìm theo danh mục chính ra cả giao dịch ở danh mục phụ; giao dịch mang tên danh mục chính", async () => {
    const { user, shop, spend } = await newLedger();
    const drinks = (await createCategory(user.id, { name: "Đồ uống", type: "expense", icon: "cup-straw" })).id;
    const tea = (await createCategory(user.id, { name: "Trà sữa", type: "expense", icon: "bubble-tea", parentId: drinks })).id;
    await spend(35_000, "2026-12-10", tea, undefined, "Trà sữa");
    await spend(45_000, "2026-12-10", drinks, undefined, "Nước cam");
    await spend(90_000, "2026-12-10", shop, undefined, "Áo");

    const byMain = await listTransactions(user.id, { limit: 20, categoryId: drinks });
    expect(byMain.items.map((t) => t.note).sort()).toEqual(["Nước cam", "Trà sữa"]);
    expect(byMain.total).toBe(2);
    expect(byMain.dayTotals["2026-12-10"].expense).toBe(80_000);
    expect((await listTransactions(user.id, { limit: 20, categoryId: tea })).items.map((t) => t.note)).toEqual(["Trà sữa"]);
    // "uống" chỉ có trong tên danh mục chính: khoản Trà sữa ra được là nhờ tìm cả tên danh mục cha.
    const found = await listTransactions(user.id, { limit: 20, q: "uống" });
    expect(found.items.map((t) => t.note).sort()).toEqual(["Nước cam", "Trà sữa"]);
    expect(found.items.find((t) => t.note === "Trà sữa")?.category).toEqual({ id: tea, name: "Trà sữa", icon: "bubble-tea", parent: { id: drinks, name: "Đồ uống" } });
  });

  it("ngân sách và báo cáo theo danh mục chính, đã gồm danh mục phụ; báo cáo chia nhỏ kèm dòng (chung)", async () => {
    const { user, food, shop, spend } = await newLedger();
    const tea = (await createCategory(user.id, { name: "Trà sữa", type: "expense", icon: "bubble-tea", parentId: food })).id;
    await spend(35_000, "2026-12-10", tea);
    await spend(45_000, "2026-12-11", food);
    await spend(20_000, "2026-11-11", tea);
    await saveBudgetMonth(user.id, { month: "2026-12", total: null, items: [{ categoryId: food, limit: 100_000 }] });
    await expect(saveBudgetMonth(user.id, { month: "2026-12", total: null, items: [{ categoryId: tea, limit: 50_000 }] })).rejects.toThrow("Danh mục không hợp lệ");

    const budget = await getBudgetMonth(user.id, "2026-12", "2026-12-22");
    expect(budget.items.some((i) => i.categoryId === tea)).toBe(false);
    expect(budget.items.find((i) => i.categoryId === food)).toMatchObject({ spent: 80_000, limit: 100_000, memberIds: [food, tea] });
    expect(budget.spent).toBe(80_000);

    const report = await getMonthReport(user.id, "2026-12", "2026-12-22");
    expect(report.categories.find((c) => c.categoryId === shop)).toBeUndefined();
    expect(report.categories.find((c) => c.categoryId === food)).toEqual({
      categoryId: food, name: "Ăn", icon: "utensils", current: 80_000, previous: 20_000,
      children: [
        { categoryId: food, name: "Ăn (chung)", icon: "utensils", current: 45_000, previous: 0 },
        { categoryId: tea, name: "Trà sữa", icon: "bubble-tea", current: 35_000, previous: 20_000 },
      ],
    });
  });

  it("cây danh mục: danh mục phụ mất cha đứng như danh mục chính; không có danh mục phụ có tiền thì không chia nhỏ", () => {
    const rows = [
      { id: 1, name: "Ăn uống", icon: "utensils", parentId: null },
      { id: 1001, name: "Cà phê", icon: "coffee", parentId: 1 },
      { id: 1050, name: "Lạc", icon: "tag", parentId: 99 },
    ];
    expect(categoryTree(rows).map((c) => [c.id, c.children.map((s) => s.id)])).toEqual([[1, [1001]], [1050, []]]);
    expect(mainIds(rows)).toEqual(new Map([[1, 1], [1001, 1], [1050, 1050]]));
    const only = compareByCategory(rows, new Map([[1, 10_000]]), new Map());
    expect(only).toEqual([{ categoryId: 1, name: "Ăn uống", icon: "utensils", current: 10_000, previous: 0, children: [] }]);
  });
});
