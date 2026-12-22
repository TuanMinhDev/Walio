"use client";
import { useQuery } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import type { ThemeKey } from "@/lib/themes";

type ThemeState = {
  /** Màu đang áp dụng cho mọi người. */
  saved: ThemeKey;
  /** Màu admin đang xem thử, chỉ trên máy admin. */
  preview: ThemeKey | null;
  setPreview: (theme: ThemeKey | null) => void;
};
const ThemeContext = createContext<ThemeState | null>(null);

export function useTheme() {
  const state = useContext(ThemeContext);
  if (!state) throw new Error("useTheme phải nằm trong ThemeProvider");
  return state;
}

/** Đặt ở gốc để màu xem thử giữ nguyên khi admin mở màn khác. */
export function ThemeProvider({ initial, children }: { initial: ThemeKey; children: ReactNode }) {
  const [preview, setPreview] = useState<ThemeKey | null>(null);
  // Máy đang mở sẵn sẽ tự nhận màu mới khi quay lại tab.
  const { data } = useQuery({
    queryKey: ["theme"],
    queryFn: () => api.get<{ theme: ThemeKey }>("/settings/theme"),
    initialData: { theme: initial },
    staleTime: 5 * 60_000,
  });
  const saved = data.theme;
  const shown = preview ?? saved;
  useEffect(() => {
    document.documentElement.dataset.theme = shown;
  }, [shown]);
  const state = useMemo(() => ({ saved, preview: preview === saved ? null : preview, setPreview }), [saved, preview]);
  return <ThemeContext value={state}>{children}</ThemeContext>;
}
