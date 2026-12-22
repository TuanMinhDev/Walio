"use client";
import { useQuery } from "@tanstack/react-query";
import { api, withQuery } from "@/lib/api";
import type { BudgetMonth } from "@/lib/types";

export const useBudget = (month: string) =>
  useQuery({ queryKey: ["budget", month], queryFn: () => api.get<BudgetMonth>(withQuery("/budgets", { month })), placeholderData: (previous) => previous });
