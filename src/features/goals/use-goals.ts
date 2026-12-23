"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { GoalDto, GoalEntryKind, GoalList } from "@/lib/types";

export const useGoals = () => useQuery({ queryKey: ["goals"], queryFn: () => api.get<GoalList>("/goals") });
export const useGoal = (id: number) => useQuery({ queryKey: ["goals", id], queryFn: () => api.get<GoalDto>(`/goals/${id}`) });

/** Chữ cho từng loại lần ghi của mục tiêu. */
export const ENTRY_TEXT: Record<GoalEntryKind, { verb: string; title: string; wallet: string; done: string }> = {
  deposit: { verb: "Góp", title: "Góp cho", wallet: "Lấy từ ví", done: "Đã góp" },
  withdraw: { verb: "Rút", title: "Rút từ", wallet: "Chuyển về ví", done: "Đã rút" },
  purchase: { verb: "Mua", title: "Đã mua", wallet: "Trả bằng ví", done: "Đã ghi khoản chi" },
};
