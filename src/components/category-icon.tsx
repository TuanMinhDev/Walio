import { cn } from "@/lib/cn";
import { categoryColor } from "@/lib/category-colors";
import { CATEGORY_ICONS, type CategoryIconName } from "@/lib/category-icons";
import type { TransactionDto } from "@/lib/types";
import { Sticker } from "./sticker";

const known = (icon: string) => (CATEGORY_ICONS.includes(icon as CategoryIconName) ? icon : "tag");

const SIZES = {
  small: { box: "size-8 rounded-[10px]", sticker: 21 },
  normal: { box: "size-11 rounded-2xl", sticker: 28 },
  big: { box: "size-14 rounded-[20px]", sticker: 36 },
};

/** Ô hình dán của danh mục trên nền màu nhạt riêng. small dùng cho danh mục phụ nằm dưới danh mục chính. */
export function CategoryTile({ icon, big, small }: { icon: string; big?: boolean; small?: boolean }) {
  const size = SIZES[big ? "big" : small ? "small" : "normal"];
  return (
    <span className={cn("grid shrink-0 place-items-center", size.box)} style={{ background: categoryColor(icon).bg }}>
      <Sticker name={known(icon)} size={size.sticker} className="drop-shadow-[0_2px_2px_#0f172a1f]" />
    </span>
  );
}

export function TransactionTile({ transaction }: { transaction: Pick<TransactionDto, "type" | "category" | "icon"> }) {
  if (transaction.type === "transfer") {
    return <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-soft"><Sticker name="ui-transfer" size={26} /></span>;
  }
  return <CategoryTile icon={transaction.icon ?? transaction.category?.icon ?? "tag"} />;
}
