import type { CategoryDto } from "@/lib/types";
import { conflict, notFound } from "@/server/http/errors";
import { categoryRepo } from "./repo";
import type { CategoryInput, CategoryUpdate } from "./schema";

export async function listCategories(userId: number): Promise<CategoryDto[]> {
  const rows = await categoryRepo.list(userId);
  return rows.map((c) => ({ id: c.id, name: c.name, type: c.type, icon: c.icon, isSystem: c.userId === null }));
}

export async function createCategory(userId: number, input: CategoryInput) {
  if (await categoryRepo.findByName(userId, input.name, input.type)) throw conflict("Đã có danh mục tên này", "name");
  return categoryRepo.create(userId, input);
}

/** Danh mục mặc định dùng chung nên không ai sửa hay xóa được từ đây. */
export async function updateCategory(userId: number, id: number, input: CategoryUpdate) {
  const { count } = await categoryRepo.update(userId, id, input);
  if (!count) throw notFound("danh mục");
}

export async function removeCategory(userId: number, id: number) {
  const category = await categoryRepo.findVisible(userId, id);
  if (!category || category.userId !== userId) throw notFound("danh mục");
  if (await categoryRepo.countTransactions(id)) throw conflict("Danh mục đã có giao dịch nên không xóa được");
  await categoryRepo.remove(userId, id);
}
