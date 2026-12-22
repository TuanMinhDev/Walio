import type { CategoryIconName } from "../../src/lib/category-icons";
import type { CategoryType } from "../../src/lib/types";
import { db } from "../../src/server/db";

const DEFAULTS: [string, CategoryType, CategoryIconName][] = [
  ["Ăn uống", "expense", "utensils"],
  ["Nhà cửa", "expense", "house"],
  ["Hóa đơn", "expense", "zap"],
  ["Đi lại", "expense", "bike"],
  ["Mua sắm", "expense", "shopping-bag"],
  ["Giải trí", "expense", "clapperboard"],
  ["Sức khỏe", "expense", "heart-pulse"],
  ["Khác", "expense", "tag"],
  ["Lương", "income", "briefcase"],
  ["Làm thêm", "income", "laptop"],
  ["Thưởng", "income", "gift"],
  ["Thu khác", "income", "hand-coins"],
];

export async function seedCategories() {
  const existing = await db.category.findMany({ where: { userId: null }, select: { name: true, type: true } });
  const has = new Set(existing.map((c) => `${c.type}:${c.name}`));
  const data = DEFAULTS.filter(([name, type]) => !has.has(`${type}:${name}`)).map(([name, type, icon]) => ({ name, type, icon }));
  if (data.length) await db.category.createMany({ data });
  console.log(`Danh mục mặc định: thêm ${data.length}, đã có ${existing.length}`);
}
