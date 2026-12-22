/** Bốn bảng màu đã duyệt. Màu cụ thể nằm ở src/styles/themes.css. */
export const THEMES = [
  { key: "blue", name: "Xanh dương" },
  { key: "green", name: "Xanh lá" },
  { key: "peach", name: "Cam đào" },
  { key: "lavender", name: "Tím nhạt" },
] as const;

export type ThemeKey = (typeof THEMES)[number]["key"];
export const THEME_KEYS = THEMES.map((t) => t.key) as [ThemeKey, ...ThemeKey[]];
export const DEFAULT_THEME: ThemeKey = "blue";
export const isThemeKey = (v: unknown): v is ThemeKey => THEME_KEYS.includes(v as ThemeKey);
export const themeName = (key: ThemeKey) => THEMES.find((t) => t.key === key)!.name;
