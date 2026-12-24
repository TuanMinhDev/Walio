"use client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { CategoryTile } from "@/components/category-icon";
import { SectionHead } from "@/components/page";
import { TextButton } from "@/components/ui/button";
import { LoadError, Loading } from "@/components/ui/empty";
import { Segmented } from "@/components/ui/segmented";
import { categoryTree } from "@/lib/category-tree";
import { cn } from "@/lib/cn";
import type { CategoryDto, CategoryType } from "@/lib/types";
import { CategoryDialog } from "./category-dialog";
import { useCategories } from "./use-categories";

/** Đang sửa một danh mục, hoặc đang thêm mới (parentId có giá trị là thêm danh mục phụ vào danh mục đó). */
type Editing = { category: CategoryDto } | { parentId: number | null };

const CHIP = "inline-flex min-h-10 max-w-full items-center gap-2 rounded-[14px] py-1 pr-3 pl-1 text-[14px] font-medium inset-ring-[1.5px] inset-ring-line";

/** Danh mục mặc định chỉ xem. Danh mục tự thêm (chính hay phụ) thì sửa và xóa được. */
export function CategoryManager() {
  const { data, error, refetch } = useCategories();
  const [type, setType] = useState<CategoryType>("expense");
  const [editing, setEditing] = useState<Editing | null>(null);
  const tree = categoryTree((data ?? []).filter((c) => c.type === type));
  return (
    <section>
      <SectionHead title="Danh mục"><TextButton onClick={() => setEditing({ parentId: null })}><Plus aria-hidden />Thêm danh mục</TextButton></SectionHead>
      <Segmented label="Loại danh mục" value={type} onChange={setType} className="mt-2 sm:max-w-xs" options={[["expense", "Khoản chi"], ["income", "Khoản thu"]]} />
      {!data ? <div className="mt-4">{error ? <LoadError error={error} onRetry={refetch} /> : <Loading rows={4} />}</div> : (
        <ul className="mt-4 grid gap-3 lg:grid-cols-2">
          {tree.map((main) => {
            const head = <><CategoryTile icon={main.icon} /><span className="min-w-0 wrap-anywhere">{main.name}<small className="block text-[13px] font-normal text-mut">{main.isSystem ? "Mặc định" : "Bấm để sửa"}{main.children.length ? ` · ${main.children.length} danh mục phụ` : ""}</small></span></>;
            const headBox = "flex w-full min-w-0 items-center gap-2.5 rounded-2xl p-1 text-left text-[15px] font-medium";
            return (
              <li key={main.id} className="rounded-[20px] p-2.5 inset-ring-[1.5px] inset-ring-line">
                {main.isSystem ? <div className={headBox}>{head}</div> : <button type="button" onClick={() => setEditing({ category: main })} className={`${headBox} hover:bg-soft`}>{head}</button>}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {main.children.map((sub) => {
                    const chip = <><CategoryTile icon={sub.icon} small /><span className="truncate">{sub.name}</span></>;
                    return sub.isSystem
                      ? <span key={sub.id} className={CHIP}>{chip}</span>
                      : <button key={sub.id} type="button" aria-label={`Sửa ${sub.name}`} onClick={() => setEditing({ category: sub })} className={cn(CHIP, "bg-tint/60 hover:bg-tint")}>{chip}</button>;
                  })}
                  <button type="button" onClick={() => setEditing({ parentId: main.id })} aria-label={`Thêm danh mục phụ vào ${main.name}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-[14px] px-3 text-[14px] font-medium text-strong outline-dashed outline-[1.5px] -outline-offset-[1.5px] outline-line hover:bg-soft">
                    <Plus aria-hidden className="size-4" />{main.children.length ? "Thêm" : "Thêm danh mục phụ"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && data && (
        <CategoryDialog categories={data} type={type} onClose={() => setEditing(null)}
          {...("category" in editing ? { category: editing.category } : { parentId: editing.parentId })} />
      )}
    </section>
  );
}
