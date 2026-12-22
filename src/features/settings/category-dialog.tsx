"use client";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { CategoryTile } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { api } from "@/lib/api";
import { CATEGORY_ICONS } from "@/lib/category-icons";
import type { CategoryDto, CategoryType } from "@/lib/types";
import { useAction } from "@/lib/use-action";

export function CategoryDialog({ category, type, onClose }: { category?: CategoryDto; type: CategoryType; onClose: () => void }) {
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState(category?.icon ?? "tag");
  const save = useAction(() => (category ? api.patch(`/categories/${category.id}`, { name, icon }) : api.post("/categories", { name, icon, type })), { done: category ? "Đã lưu danh mục" : "Đã thêm danh mục", onDone: onClose });
  const remove = useAction(() => api.delete(`/categories/${category?.id}`), { done: "Đã xóa danh mục", onDone: onClose });
  return (
    <Dialog title={category ? "Sửa danh mục" : `Thêm danh mục ${type === "expense" ? "chi" : "thu"}`} onClose={onClose}>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
        <Input label="Tên danh mục" value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} error={save.errorOf("name")} />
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
        {category && <p className="text-sm text-mut">Danh mục đã có giao dịch thì không xóa được.</p>}
      </form>
    </Dialog>
  );
}
