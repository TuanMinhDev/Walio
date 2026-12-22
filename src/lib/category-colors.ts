import type { CategoryIconName } from "./category-icons";

/** Mỗi danh mục một màu nhấn nhạt, giữ nguyên ở mọi bảng màu. bg là nền ô, fg là màu biểu tượng. */
export const CATEGORY_COLORS: Record<CategoryIconName, { bg: string; fg: string }> = {
  utensils: { bg: "#fff0e4", fg: "#e8590c" },
  house: { bg: "#e3f6f3", fg: "#0f8a7e" },
  zap: { bg: "#fff6d6", fg: "#b7791f" },
  bike: { bg: "#e5f2ff", fg: "#1c7ed6" },
  "shopping-bag": { bg: "#ffe8f2", fg: "#d6336c" },
  clapperboard: { bg: "#f0eaff", fg: "#7048e8" },
  "heart-pulse": { bg: "#ffe8e8", fg: "#e03131" },
  tag: { bg: "#eef1f5", fg: "#5c6b7a" },
  briefcase: { bg: "#e5f6eb", fg: "#2b8a3e" },
  laptop: { bg: "#e8ecff", fg: "#4263eb" },
  gift: { bg: "#ffe9ef", fg: "#c2255c" },
  "hand-coins": { bg: "#e2f7ee", fg: "#099268" },
  "graduation-cap": { bg: "#e6f4ff", fg: "#1971c2" },
  baby: { bg: "#ffefe3", fg: "#f76707" },
  plane: { bg: "#e1f8fb", fg: "#0c8599" },
  "paw-print": { bg: "#fff2de", fg: "#d9480f" },
};

export const categoryColor = (icon: string) => CATEGORY_COLORS[icon as CategoryIconName] ?? CATEGORY_COLORS.tag;
