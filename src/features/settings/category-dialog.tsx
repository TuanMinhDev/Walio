"use client";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { CategoryTile } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/field";
import { api } from "@/lib/api";
import { CATEGORY_ICONS } from "@/lib/category-icons";
import type { CategoryDto, CategoryType } from "@/lib/types";
import { useAction } from "@/lib/use-action";

type Props = {
  /** Có thì đang sửa danh mục này, không thì đang thêm mới. */
  category?: CategoryDto;
  /** Thêm mới vào sẵn danh mục chính này (thêm danh mục phụ). */
  parentId?: number | null;
  /** Mọi danh mục, để chọn danh mục chính. */
  categories: CategoryDto[];
  type: CategoryType;
  onClose: () => void;
};

export function CategoryDialog({ category, parentId: startParent = null, categories, type, onClose }: Props) {
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState(category?.icon ?? "tag");
  const [parentId, setParentId] = useState<number | null>(category ? category.parentId : startParent);
  const mains = categories.filter((c) => c.type === type && c.parentId === null && c.id !== category?.id);
  const hasChildren = !!category && categories.some((c) => c.parentId === category.id);
  const save = useAction(() => (category ? api.patch(`/categories/${category.id}`, { name, icon, parentId }) : api.post("/categories", { name, icon, type, parentId })),
    { done: category ? "Đã lưu danh mục" : "Đã thêm danh mục", onDone: onClose });
  const remove = useAction(() => api.delete(`/categories/${category?.id}`), { done: "Đã xóa danh mục", onDone: onClose });
  const title = category ? "Sửa danh mục" : parentId ? "Thêm danh mục phụ" : `Thêm danh mục ${type === "expense" ? "chi" : "thu"}`;
  return (
    <Dialog title={title} onClose={onClose}>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
        <Input label="Tên danh mục" value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} error={save.errorOf("name")} />
        <Select label="Thuộc danh mục" value={parentId ?? ""} disabled={hasChildren} onChange={(e) => setParentId(Number(e.target.value) || null)} error={save.errorOf("parentId")}
          hint={hasChildren ? "Danh mục này đang có danh mục phụ nên giữ là danh mục chính." : "Chọn một danh mục chính nếu đây là danh mục phụ, ví dụ Cà phê thuộc Ăn uống."}>
          <option value="">Không, đây là danh mục chính</option>
          {mains.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <fieldset className="min-w-0">
          <legend className="mb-2 text-[14.5px] font-medium text-mut">Biểu tượng</legend>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
            {CATEGORY_ICONS.map((key, i) => <button key={key} type="button" aria-label={`Biểu tượng ${i + 1}`} aria-pressed={key === icon} onClick={() => setIcon(key)} className="justify-self-start rounded-[14px] transition-transform hover:scale-105 aria-pressed:ring-[2.5px] aria-pressed:ring-primary aria-pressed:ring-offset-2"><CategoryTile icon={key} /></button>)}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" className="flex-1" disabled={save.pending}>{category ? "Lưu danh mục" : "Thêm danh mục"}</Button>
          {category && <Button variant="dangerGhost" disabled={remove.pending} onClick={() => remove.run()}><Trash2 aria-hidden />Xóa</Button>}
        </div>
        {category && <p className="text-sm text-mut">Danh mục đã có giao dịch hoặc còn danh mục phụ thì không xóa được.</p>}
      </form>
    </Dialog>
  );
}
