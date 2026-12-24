import { z } from "zod";
import { CATEGORY_ICONS } from "@/lib/category-icons";

const name = z.string("Nhập tên danh mục").trim().min(1, "Nhập tên danh mục").max(60, "Tên tối đa 60 ký tự");
const icon = z.enum(CATEGORY_ICONS, "Chọn biểu tượng");
/** Rỗng là danh mục chính. */
const parentId = z.number().int().positive().nullable();

export const categorySchema = z.object({ name, icon, type: z.enum(["income", "expense"], "Chọn loại danh mục"), parentId: parentId.optional() });
export const categoryUpdateSchema = z.object({ name, icon, parentId }).partial();

export type CategoryInput = z.infer<typeof categorySchema>;
export type CategoryUpdate = z.infer<typeof categoryUpdateSchema>;
