/** Tên hình dán được phép lưu trong DB. Hình nằm ở public/stickers/<tên>.webp. */
export const CATEGORY_ICONS = [
  "utensils", "coffee", "beer", "popcorn", "house", "zap", "water", "phone", "repair",
  "bike", "car", "bus", "fuel", "plane", "shopping-bag", "shirt", "beauty", "package",
  "clapperboard", "game", "music", "party", "heart-pulse", "hospital", "graduation-cap", "book",
  "baby", "paw-print", "gift", "lixi", "briefcase", "laptop", "hand-coins", "coin", "invest", "piggy", "receipt", "tag",
] as const;
export type CategoryIconName = (typeof CATEGORY_ICONS)[number];
