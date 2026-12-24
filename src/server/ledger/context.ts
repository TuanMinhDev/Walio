import { AsyncLocalStorage } from "node:async_hooks";
import type { PrismaClient } from "@/generated/prisma/client";
import { db } from "../db";

/** Thông tin Cloudinary để lưu ảnh. */
export type CloudCreds = { cloudName: string; apiKey: string; apiSecret: string };

/**
 * Sổ của người đang gọi API: DB chứa ví, danh mục, giao dịch, ngân sách của họ.
 * storeId rỗng là sổ nằm ở DB trong .env. cloud là Cloudinary riêng, rỗng thì dùng Cloudinary chung.
 * keyOwner: tài khoản có nhóm khóa AI riêng thì là id của họ, rỗng thì dùng nhóm khóa chung.
 * moving: admin đang chuyển DB hoặc kho ảnh của người này, sổ chỉ xem không ghi (xem lock.ts).
 */
export type Ledger = { client: PrismaClient; storeId: number | null; cloud: CloudCreds | null; keyOwner: number | null; moving?: boolean };

export const MAIN_LEDGER: Ledger = { client: db, storeId: null, cloud: null, keyOwner: null };

const storage = new AsyncLocalStorage<Ledger>();

/** DB chứa sổ của người đang gọi. Ngoài một yêu cầu API (script, test) thì là DB trong .env. */
export const ledger = () => storage.getStore()?.client ?? db;
export const currentLedger = () => storage.getStore() ?? MAIN_LEDGER;
export const withLedger = <T>(value: Ledger, run: () => Promise<T>) => storage.run(value, run);
