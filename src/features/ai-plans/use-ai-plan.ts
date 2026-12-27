"use client";
import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { MyAiPlan } from "@/lib/types";

export const useMyAiPlan = () => useQuery({ queryKey: ["ai-plan"], queryFn: () => api.get<MyAiPlan>("/ai/plan") });

/** Máy chủ trả mã 402 khi hết lượt AI: hiện thẻ Hết lượt thay vì báo lỗi. */
export const isOutOfCredit = (error: unknown) => error instanceof ApiError && error.status === 402;
