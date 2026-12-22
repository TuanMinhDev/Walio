import {
  ArrowLeftRight, Baby, Bike, Briefcase, Clapperboard, Gift, GraduationCap, HandCoins, HeartPulse, House, Laptop,
  PawPrint, Plane, ShoppingBag, Tag, Utensils, Zap, type LucideIcon,
} from "lucide-react";
import type { CategoryIconName } from "@/lib/category-icons";
import type { TransactionDto } from "@/lib/types";
import { Tile } from "./ui/tag";

const ICONS: Record<CategoryIconName, LucideIcon> = {
  utensils: Utensils, house: House, zap: Zap, bike: Bike, "shopping-bag": ShoppingBag, clapperboard: Clapperboard,
  "heart-pulse": HeartPulse, tag: Tag, briefcase: Briefcase, laptop: Laptop, gift: Gift, "hand-coins": HandCoins,
  "graduation-cap": GraduationCap, baby: Baby, plane: Plane, "paw-print": PawPrint,
};

export function CategoryTile({ icon }: { icon: string }) {
  const Icon = ICONS[icon as CategoryIconName] ?? Tag;
  return <Tile><Icon aria-hidden /></Tile>;
}

export function TransactionTile({ transaction }: { transaction: Pick<TransactionDto, "type" | "category"> }) {
  if (transaction.type === "transfer") return <Tile tone="mut"><ArrowLeftRight aria-hidden /></Tile>;
  return <CategoryTile icon={transaction.category?.icon ?? "tag"} />;
}
