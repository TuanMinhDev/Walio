"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { SmartStatus } from "@/lib/types";

/** AI và Cloudinary đã sẵn sàng chưa. enabled false: không hỏi (admin không có sổ nên không có trạng thái này). */
export const useSmartStatus = (enabled = true) =>
  useQuery({ queryKey: ["smart-status"], queryFn: () => api.get<SmartStatus & { ownStore: boolean }>("/smart/status"), enabled });
