/** Tên hình dán được phép lưu trong DB. Hình nằm ở public/stickers/<tên>.webp. */
export const CATEGORY_ICONS = [
  "utensils", "coffee", "bubble-tea", "beverage-box", "cup-straw", "baguette", "rice", "restaurant", "oden", "cart", "beer", "popcorn",
  "house", "key", "couch", "broom", "zap", "water", "globe", "phone", "television", "fire", "repair",
  "bike", "car", "bus", "fuel", "parking", "taxi", "wrench", "plane",
  "shopping-bag", "shirt", "shoe", "beauty", "headphone", "package",
  "clapperboard", "beach", "game", "soccer", "music", "party",
  "heart-pulse", "hospital", "tooth", "shield", "graduation-cap", "book",
  "baby", "paw-print", "gift", "ring", "handshake", "lixi", "briefcase", "laptop", "hand-coins", "coin", "invest", "piggy", "receipt", "tag",
] as const;
export type CategoryIconName = (typeof CATEGORY_ICONS)[number];
