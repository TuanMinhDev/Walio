import type { CategoryDto, CategoryType } from "@/lib/types";
import { badRequest, conflict, notFound } from "@/server/http/errors";
import { categoryRepo } from "./repo";
import type { CategoryInput, CategoryUpdate } from "./schema";

export async function listCategories(userId: number): Promise<CategoryDto[]> {
  const rows = await categoryRepo.list(userId);
  return rows.map((c) => ({ id: c.id, name: c.name, type: c.type, icon: c.icon, parentId: c.parentId, isSystem: c.userId === null }));
}

/** Danh mục phụ chỉ nằm dưới một danh mục chính cùng loại mà người này thấy được, không lồng thêm tầng. */
async function assertParent(userId: number, parentId: number, type: CategoryType) {
  const parent = await categoryRepo.findVisible(userId, parentId);
  if (!parent || parent.type !== type) throw badRequest("Danh mục chính không hợp lệ", "parentId");
  if (parent.parentId !== null) throw badRequest("Chỉ chọn được danh mục chính, danh mục phụ không chứa danh mục phụ khác", "parentId");
}

export async function createCategory(userId: number, input: CategoryInput) {
  if (await categoryRepo.findByName(userId, input.name, input.type)) throw conflict("Đã có danh mục tên này", "name");
  if (input.parentId) await assertParent(userId, input.parentId, input.type);
  return categoryRepo.create(userId, input);
}

/** Danh mục mặc định dùng chung nên không ai sửa hay xóa được từ đây. */
export async function updateCategory(userId: number, id: number, input: CategoryUpdate) {
  const category = await categoryRepo.findVisible(userId, id);
  if (!category || category.userId !== userId) throw notFound("danh mục");
  if (input.parentId) {
    if (input.parentId === id) throw badRequest("Danh mục không nằm trong chính nó được", "parentId");
    if (await categoryRepo.countChildren(userId, id)) throw badRequest("Danh mục này đang có danh mục phụ nên không làm danh mục phụ được", "parentId");
    await assertParent(userId, input.parentId, category.type);
  }
  await categoryRepo.update(userId, id, input);
}

export async function removeCategory(userId: number, id: number) {
  const category = await categoryRepo.findVisible(userId, id);
  if (!category || category.userId !== userId) throw notFound("danh mục");
  if (await categoryRepo.countChildren(userId, id)) throw conflict("Danh mục còn danh mục phụ, bạn xóa hoặc chuyển các danh mục phụ trước");
  if (await categoryRepo.countTransactions(id)) throw conflict("Danh mục đã có giao dịch nên không xóa được");
  await categoryRepo.remove(userId, id);
}
