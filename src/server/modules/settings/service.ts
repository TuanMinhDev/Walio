import { z } from "zod";
import { DEFAULT_THEME, isThemeKey, THEME_KEYS, type ThemeKey } from "@/lib/themes";
import type { ThemeSetting } from "@/lib/types";
import { db } from "@/server/db";

const THEME = "theme";
export const themeSchema = z.object({ theme: z.enum(THEME_KEYS, "Bảng màu không có trong danh sách") });

export async function getThemeSetting(): Promise<ThemeSetting> {
  const row = await db.appSetting.findUnique({ where: { key: THEME }, include: { updatedBy: { select: { name: true } } } });
  return {
    theme: isThemeKey(row?.value) ? row.value : DEFAULT_THEME,
    updatedAt: row?.updatedAt.toISOString() ?? null,
    updatedBy: row?.updatedBy?.name ?? null,
  };
}

export async function saveTheme(adminId: number, theme: ThemeKey) {
  const data = { value: theme, updatedById: adminId };
  await db.appSetting.upsert({ where: { key: THEME }, create: { key: THEME, ...data }, update: data });
  return getThemeSetting();
}
