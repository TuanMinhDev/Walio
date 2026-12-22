"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { SmartStatus } from "@/lib/types";

/** AI và Cloudinary đã sẵn sàng chưa. */
export const useSmartStatus = () => useQuery({ queryKey: ["smart-status"], queryFn: () => api.get<SmartStatus & { ownStore: boolean }>("/smart/status") });
