"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api, withQuery } from "@/lib/api";
import type { TransactionPage, TransactionType } from "@/lib/types";

export type Filters = { q: string; type: TransactionType | "all"; categoryId: string; walletId: string; month: string };
export const NO_FILTERS: Filters = { q: "", type: "all", categoryId: "", walletId: "", month: "" };

export function useTransactions(filters: Filters) {
  const { type, ...rest } = filters;
  return useInfiniteQuery({
    queryKey: ["transactions", filters],
    queryFn: ({ pageParam }) => api.get<TransactionPage>(withQuery("/transactions", { ...rest, type: type === "all" ? "" : type, cursor: pageParam })),
    initialPageParam: null as number | null,
    getNextPageParam: (page) => page.nextCursor,
    placeholderData: (previous) => previous,
  });
}
