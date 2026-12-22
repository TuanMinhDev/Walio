"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { CategoryDto } from "@/lib/types";

export const useCategories = () => useQuery({ queryKey: ["categories"], queryFn: () => api.get<CategoryDto[]>("/categories") });
