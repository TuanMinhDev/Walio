import type { AiBank } from "@/lib/types";
import { db } from "@/server/db";

const BANK_KEY = "ai_pay_bank";

const save = (adminId: number, key: string, value: string) =>
  db.appSetting.upsert({ where: { key }, create: { key, value, updatedById: adminId }, update: { value, updatedById: adminId } });

/** Tài khoản nhận tiền mua gói, null là admin chưa nhập (chưa bán được). Lưu một dòng JSON trong app_settings. */
export async function payBank(): Promise<AiBank | null> {
  const row = await db.appSetting.findUnique({ where: { key: BANK_KEY } });
  if (!row) return null;
  try {
    const { bin, account, holder } = JSON.parse(row.value) as AiBank;
    return bin && account && holder ? { bin, account, holder } : null;
  } catch {
    return null;
  }
}

export const savePayBank = (adminId: number, bank: AiBank) =>
  save(adminId, BANK_KEY, JSON.stringify({ bin: bank.bin, account: bank.account, holder: bank.holder }));

const PRICING_TIERS_KEY = "pricing_show_tiers";

/** Trang Bảng giá có hiện phần gói Plus, Pro, Max không. Chưa đặt lần nào là hiện. */
export async function pricingShowsTiers() {
  const row = await db.appSetting.findUnique({ where: { key: PRICING_TIERS_KEY } });
  return row?.value !== "0";
}

export const savePricingShowsTiers = (adminId: number, show: boolean) => save(adminId, PRICING_TIERS_KEY, show ? "1" : "0");
