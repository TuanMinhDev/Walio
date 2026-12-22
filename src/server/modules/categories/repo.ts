import { db } from "@/server/db";
import type { CategoryInput, CategoryUpdate } from "./schema";

const visibleTo = (userId: number) => ({ OR: [{ userId: null }, { userId }] });

export const categoryRepo = {
  list: (userId: number) => db.category.findMany({ where: visibleTo(userId), orderBy: { id: "asc" } }),
  findVisible: (userId: number, id: number) => db.category.findFirst({ where: { id, ...visibleTo(userId) } }),
  findByName: (userId: number, name: string, type: "income" | "expense") =>
    db.category.findFirst({ where: { name, type, ...visibleTo(userId) } }),
  create: (userId: number, data: CategoryInput) => db.category.create({ data: { ...data, userId }, select: { id: true } }),
  update: (userId: number, id: number, data: CategoryUpdate) => db.category.updateMany({ where: { id, userId }, data }),
  remove: (userId: number, id: number) => db.category.deleteMany({ where: { id, userId } }),
  countTransactions: (id: number) => db.transaction.count({ where: { categoryId: id } }),
};
