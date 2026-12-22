"use client";
import { MotionConfig } from "motion/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api";
import type { ThemeKey } from "@/lib/themes";
import { ThemeProvider } from "./theme/theme-provider";
import { ToastProvider } from "./ui/toast";

const createClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Lỗi 4xx có thử lại cũng vậy. Mất mạng hoặc lỗi máy chủ thì thử thêm một lần.
        retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  });

export function Providers({ theme, children }: { theme: ThemeKey; children: ReactNode }) {
  const [client] = useState(createClient);
  return (
    <QueryClientProvider client={client}>
      {/* Máy bật "giảm chuyển động" thì Motion bỏ các chuyển động trượt, phóng. */}
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <ThemeProvider initial={theme}>{children}</ThemeProvider>
        </ToastProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
