import { cn } from "@/lib/cn";
import { categoryColor } from "@/lib/category-colors";
import { CATEGORY_ICONS, type CategoryIconName } from "@/lib/category-icons";
import type { TransactionDto } from "@/lib/types";
import { Sticker } from "./sticker";

const known = (icon: string) => (CATEGORY_ICONS.includes(icon as CategoryIconName) ? icon : "tag");

/** Ô hình dán của danh mục trên nền màu nhạt riêng. */
export function CategoryTile({ icon, big }: { icon: string; big?: boolean }) {
  return (
    <span className={cn("grid shrink-0 place-items-center", big ? "size-14 rounded-[20px]" : "size-11 rounded-2xl")} style={{ background: categoryColor(icon).bg }}>
      <Sticker name={known(icon)} size={big ? 36 : 28} className="drop-shadow-[0_2px_2px_#0f172a1f]" />
    </span>
  );
}

export function TransactionTile({ transaction }: { transaction: Pick<TransactionDto, "type" | "category"> }) {
  if (transaction.type === "transfer") {
    return <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-soft"><Sticker name="ui-transfer" size={26} /></span>;
  }
  return <CategoryTile icon={transaction.category?.icon ?? "tag"} />;
}
