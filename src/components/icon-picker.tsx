"use client";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { ICON_GROUPS, foldText, iconLabel, iconWords } from "@/lib/category-icons";
import { CategoryTile } from "./category-icon";
import { ActionSheet } from "./ui/action-sheet";

type PickerProps = {
  value: string | null;
  /** Hình của danh mục. Có thì hiện nút "Dùng hình của danh mục" để bỏ hình riêng (chọn null). */
  fallback?: string;
  onPick: (icon: string | null) => void;
  onClose: () => void;
};

/** Tấm chọn hình theo nhóm, tìm được theo nhãn và từ khóa, gõ có dấu hay không dấu đều được. */
export function IconPicker({ value, fallback, onPick, onClose }: PickerProps) {
  const [query, setQuery] = useState("");
  const q = foldText(query);
  const groups = useMemo(
    () => ICON_GROUPS
      .map((g) => ({ ...g, icons: q ? g.icons.filter((name) => foldText([iconLabel(name), ...iconWords(name)].join(" ")).includes(q)) : g.icons }))
      .filter((g) => g.icons.length),
    [q],
  );
  const pick = (icon: string | null) => {
    onPick(icon);
    onClose();
  };
  return (
    <ActionSheet title="Chọn hình" onClose={onClose} wide>
      <span className="relative block">
        <Search aria-hidden className="absolute top-3.5 left-3.5 size-5 text-mut" />
        {/* Tấm này có thể nằm trong một form khác: Enter không được gửi form đó. */}
        <input type="search" aria-label="Tìm hình" placeholder="Tìm: phở, gym, cắt tóc…" value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          className="h-12 w-full rounded-xl bg-soft pr-3.5 pl-11 text-[16px] outline-none placeholder:text-mut focus:ring-2 focus:ring-primary" />
      </span>
      {fallback !== undefined && !q && (
        <button type="button" aria-pressed={value === null} onClick={() => pick(null)}
          className="mt-3 flex w-full items-center gap-3 rounded-2xl p-2 text-left text-[15px] font-medium inset-ring-[1.5px] inset-ring-line hover:bg-soft aria-pressed:bg-tint aria-pressed:inset-ring-2 aria-pressed:inset-ring-primary">
          <CategoryTile icon={fallback} />Dùng hình của danh mục
        </button>
      )}
      {groups.map((g) => (
        <section key={g.name} className="mt-4">
          <h3 className="mb-2 text-[14px] font-semibold text-mut">{g.name}</h3>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-9">
            {g.icons.map((name) => (
              <button key={name} type="button" title={iconLabel(name)} aria-label={iconLabel(name)} aria-pressed={name === value} onClick={() => pick(name)}
                className="justify-self-center rounded-[14px] transition-transform hover:scale-105 aria-pressed:ring-[2.5px] aria-pressed:ring-primary aria-pressed:ring-offset-2">
                <CategoryTile icon={name} />
              </button>
            ))}
          </div>
        </section>
      ))}
      {!groups.length && <p className="mt-5 text-mut">Không có hình nào khớp “{query}”.</p>}
    </ActionSheet>
  );
}

type ChoiceProps = { icon: string | null; fallback: string; onChange: (icon: string | null) => void };

/** Ô hình bấm được, nhãn nhỏ "Đổi" bên dưới; icon rỗng thì hiện hình của danh mục. */
export function IconChoice({ icon, fallback, onChange }: ChoiceProps) {
  const [open, setOpen] = useState(false);
  const shown = icon ?? fallback;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Hình ${iconLabel(shown)}, bấm để đổi`}
        className="relative shrink-0 rounded-2xl transition-transform hover:scale-105 active:scale-95">
        <CategoryTile icon={shown} />
        <span aria-hidden className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-md bg-white px-1.5 text-[10.5px] leading-4 font-semibold text-strong ring-1 ring-line">Đổi</span>
      </button>
      {open && <IconPicker value={icon} fallback={fallback} onPick={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}
