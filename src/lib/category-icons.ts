/** Tên biểu tượng được phép lưu trong DB. Hình vẽ ở src/components/category-icon.tsx. */
export const CATEGORY_ICONS = [
  "utensils", "house", "zap", "bike", "shopping-bag", "clapperboard", "heart-pulse", "tag",
  "briefcase", "laptop", "gift", "hand-coins", "graduation-cap", "baby", "plane", "paw-print",
] as const;
export type CategoryIconName = (typeof CATEGORY_ICONS)[number];
