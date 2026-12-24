import { Fragment } from "react";
import { categoryTree } from "@/lib/category-tree";
import type { CategoryDto } from "@/lib/types";

/**
 * Các dòng option của ô chọn danh mục (thẻ select của trình duyệt).
 * groups: danh mục có danh mục phụ thành một nhóm, danh mục chính đứng đầu nhóm.
 * indent: khi ô chọn đã chia nhóm theo thu, chi (nhóm không lồng được), danh mục phụ thụt vào dưới danh mục chính.
 */
export function CategoryOptions({ categories, mode = "groups" }: { categories: CategoryDto[]; mode?: "groups" | "indent" }) {
  return categoryTree(categories).map((c) => {
    const subs = c.children.map((s) => <option key={s.id} value={s.id}>{mode === "indent" ? `\u00a0\u00a0\u00a0\u00a0${s.name}` : s.name}</option>);
    if (!subs.length) return <option key={c.id} value={c.id}>{c.name}</option>;
    if (mode === "indent") return <Fragment key={c.id}><option value={c.id}>{c.name}</option>{subs}</Fragment>;
    return <optgroup key={c.id} label={c.name}><option value={c.id}>{c.name}</option>{subs}</optgroup>;
  });
}
