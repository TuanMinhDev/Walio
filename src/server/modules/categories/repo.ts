import { ledger } from "@/server/ledger/context";
import type { CategoryInput, CategoryUpdate } from "./schema";

const visibleTo = (userId: number) => ({ OR: [{ userId: null }, { userId }] });

export const categoryRepo = {
  list: (userId: number) => ledger().category.findMany({ where: visibleTo(userId), orderBy: { id: "asc" } }),
  findVisible: (userId: number, id: number) => ledger().category.findFirst({ where: { id, ...visibleTo(userId) } }),
  findByName: (userId: number, name: string, type: "income" | "expense") =>
    ledger().category.findFirst({ where: { name, type, ...visibleTo(userId) } }),
  create: (userId: number, data: CategoryInput) => ledger().category.create({ data: { ...data, userId }, select: { id: true } }),
  update: (userId: number, id: number, data: CategoryUpdate) => ledger().category.updateMany({ where: { id, userId }, data }),
  remove: (userId: number, id: number) => ledger().category.deleteMany({ where: { id, userId } }),
  countTransactions: (id: number) => ledger().transaction.count({ where: { categoryId: id } }),
  /** Danh mục phụ của danh mục này mà người này thấy được. */
  countChildren: (userId: number, id: number) => ledger().category.count({ where: { parentId: id, ...visibleTo(userId) } }),
};
