import { z } from "zod";
import { MAX_AMOUNT } from "@/lib/money";

export const walletSchema = z.object({
  name: z.string("Nhập tên ví").trim().min(1, "Nhập tên ví").max(60, "Tên ví tối đa 60 ký tự"),
  type: z.enum(["cash", "bank", "ewallet", "savings", "other"], "Chọn loại ví"),
  openingBalance: z.number("Nhập số dư đầu").int().min(0, "Số dư đầu không được âm").max(MAX_AMOUNT, "Số tiền quá lớn"),
});
export const walletUpdateSchema = walletSchema.partial().extend({ isArchived: z.boolean().optional() });

export type WalletInput = z.infer<typeof walletSchema>;
export type WalletUpdate = z.infer<typeof walletUpdateSchema>;
