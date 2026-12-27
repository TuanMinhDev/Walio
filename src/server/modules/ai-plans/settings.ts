import type { AiBank } from "@/lib/types";
import { db } from "@/server/db";

/** Lượt miễn phí mỗi tháng của mọi người, khi admin chưa đặt riêng. */
export const DEFAULT_FREE = 30;
const FREE_KEY = "ai_free_monthly";
const BANK_KEY = "ai_pay_bank";

const save = (adminId: number, key: string, value: string) =>
  db.appSetting.upsert({ where: { key }, create: { key, value, updatedById: adminId }, update: { value, updatedById: adminId } });

export async function freeDefault() {
  const row = await db.appSetting.findUnique({ where: { key: FREE_KEY } });
  const n = Number(row?.value);
  return row && Number.isInteger(n) && n >= 0 ? n : DEFAULT_FREE;
}

export const saveFreeDefault = (adminId: number, credits: number) => save(adminId, FREE_KEY, String(credits));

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
