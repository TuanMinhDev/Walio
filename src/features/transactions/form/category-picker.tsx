import { CategoryTile } from "@/components/category-icon";
import type { CategoryDto } from "@/lib/types";

type Props = { categories: CategoryDto[]; value: number; onChange: (id: number) => void; error?: string };

export function CategoryPicker({ categories, value, onChange, error }: Props) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-[14.5px] font-medium text-mut">Danh mục</legend>
      <div className="grid grid-cols-3 gap-1.5 min-[380px]:grid-cols-4 sm:gap-2.5">
        {categories.map((c) => (
          <button key={c.id} type="button" aria-pressed={c.id === value} onClick={() => onChange(c.id)}
            className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center text-[13.5px] leading-tight font-medium inset-ring-[1.5px] inset-ring-line transition-[background-color,box-shadow,scale] hover:bg-soft active:scale-[.97] aria-pressed:bg-tint aria-pressed:inset-ring-[2.5px] aria-pressed:inset-ring-primary aria-pressed:shadow-[0_6px_16px_-10px_var(--primary)] sm:flex-row sm:gap-2.5 sm:p-2 sm:text-left sm:text-[15px]">
            <CategoryTile icon={c.icon} /><span className="min-w-0 wrap-anywhere">{c.name}</span>
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-1.5 text-sm text-danger">{error}</p>}
    </fieldset>
  );
}
