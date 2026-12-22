"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { WalletDto } from "@/lib/types";

export const useWallets = () => useQuery({ queryKey: ["wallets"], queryFn: () => api.get<WalletDto[]>("/wallets") });
