"use client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { CategoryTile } from "@/components/category-icon";
import { SectionHead } from "@/components/page";
import { TextButton } from "@/components/ui/button";
import { LoadError, Loading } from "@/components/ui/empty";
import { Segmented } from "@/components/ui/segmented";
import type { CategoryDto, CategoryType } from "@/lib/types";
import { CategoryDialog } from "./category-dialog";
import { useCategories } from "./use-categories";

/** Danh mục mặc định chỉ xem. Danh mục tự thêm thì sửa và xóa được. */
export function CategoryManager() {
  const { data, error, refetch } = useCategories();
  const [type, setType] = useState<CategoryType>("expense");
  const [editing, setEditing] = useState<CategoryDto | "new" | null>(null);
  const box = "flex min-h-[58px] w-full min-w-0 items-center gap-2.5 rounded-2xl p-2 text-left text-[15px] font-medium inset-ring-[1.5px] inset-ring-line transition-[background-color,box-shadow]";
  return (
    <section>
      <SectionHead title="Danh mục"><TextButton onClick={() => setEditing("new")}><Plus aria-hidden />Thêm danh mục</TextButton></SectionHead>
      <Segmented label="Loại danh mục" value={type} onChange={setType} className="mt-2 sm:max-w-xs" options={[["expense", "Khoản chi"], ["income", "Khoản thu"]]} />
      {!data ? <div className="mt-4">{error ? <LoadError error={error} onRetry={refetch} /> : <Loading rows={4} />}</div> : (
        <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {data.filter((c) => c.type === type).map((c) => {
            const content = <><CategoryTile icon={c.icon} /><span className="min-w-0 wrap-anywhere">{c.name}<small className="block text-[13px] font-normal text-mut">{c.isSystem ? "Mặc định" : "Bấm để sửa"}</small></span></>;
            return <li key={c.id}>{c.isSystem ? <div className={box}>{content}</div> : <button type="button" onClick={() => setEditing(c)} className={`${box} hover:bg-soft hover:shadow-[0_6px_16px_-10px_#0f172a40]`}>{content}</button>}</li>;
          })}
        </ul>
      )}
      {editing && <CategoryDialog category={editing === "new" ? undefined : editing} type={type} onClose={() => setEditing(null)} />}
    </section>
  );
}
