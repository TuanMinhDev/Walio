"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { DebtDirection, DebtList } from "@/lib/types";

export const useDebts = () => useQuery({ queryKey: ["debts"], queryFn: () => api.get<DebtList>("/debts") });

/** Chữ dùng cho từng chiều của khoản nợ. */
export const DEBT_TEXT: Record<DebtDirection, { title: string; add: string; person: string; start: string; wallet: string; pay: string; payWallet: string; paid: string }> = {
  borrowed: { title: "Tôi đang nợ", add: "Ghi khoản vay", person: "Vay của ai", start: "Ngày vay", wallet: "Tiền vay vào ví", pay: "Ghi lần trả", payWallet: "Trả từ ví", paid: "Đã trả" },
  lent: { title: "Người khác nợ tôi", add: "Ghi khoản cho vay", person: "Cho ai vay", start: "Ngày cho vay", wallet: "Tiền lấy từ ví", pay: "Ghi lần thu", payWallet: "Nhận vào ví", paid: "Đã thu" },
};
