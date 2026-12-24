import { CategoryTile } from "@/components/category-icon";
import { categoryTree, mainIds } from "@/lib/category-tree";
import type { CategoryDto } from "@/lib/types";

type Props = { categories: CategoryDto[]; value: number; onChange: (id: number) => void; error?: string };

const CHIP = "inline-flex min-h-10 max-w-full items-center gap-2 rounded-[14px] bg-white py-1 pr-3 pl-1 text-[14px] font-medium inset-ring-[1.5px] inset-ring-line transition-[background-color,box-shadow,scale] hover:bg-soft active:scale-[.97] aria-pressed:bg-tint aria-pressed:text-strong aria-pressed:inset-ring-2 aria-pressed:inset-ring-primary";

/** Chọn danh mục chính, rồi chọn thêm danh mục phụ ở hàng bên dưới nếu muốn. Bấm lại danh mục phụ đang chọn thì về danh mục chính. */
export function CategoryPicker({ categories, value, onChange, error }: Props) {
  const tree = categoryTree(categories);
  const activeMain = mainIds(categories).get(value);
  const open = tree.find((c) => c.id === activeMain && c.children.length);
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-[14.5px] font-medium text-mut">Danh mục</legend>
      <div className="grid grid-cols-3 gap-1.5 min-[380px]:grid-cols-4 sm:gap-2.5">
        {tree.map((c) => (
          <button key={c.id} type="button" aria-pressed={c.id === activeMain} onClick={() => onChange(c.id)}
            className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center text-[13.5px] leading-tight font-medium inset-ring-[1.5px] inset-ring-line transition-[background-color,box-shadow,scale] hover:bg-soft active:scale-[.97] aria-pressed:bg-tint aria-pressed:inset-ring-[2.5px] aria-pressed:inset-ring-primary aria-pressed:shadow-[0_6px_16px_-10px_var(--primary)] sm:flex-row sm:gap-2.5 sm:p-2 sm:text-left sm:text-[15px]">
            <CategoryTile icon={c.icon} /><span className="min-w-0 wrap-anywhere">{c.name}</span>
          </button>
        ))}
      </div>
      {open && (
        <div role="group" aria-label={`Danh mục phụ của ${open.name}`} className="mt-2.5 rounded-[18px] bg-soft/60 p-3 inset-ring-[1.5px] inset-ring-line">
          <p className="mb-2 text-[13.5px] font-semibold text-mut">{open.name} gồm</p>
          <div className="flex flex-wrap gap-1.5">
            {open.children.map((sub) => (
              <button key={sub.id} type="button" aria-pressed={sub.id === value} onClick={() => onChange(sub.id === value ? open.id : sub.id)} className={CHIP}>
                <CategoryTile icon={sub.icon} small /><span className="truncate">{sub.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {error && <p role="alert" className="mt-1.5 text-sm text-danger">{error}</p>}
    </fieldset>
  );
}
