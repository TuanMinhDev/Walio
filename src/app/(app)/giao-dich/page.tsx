import type { Metadata } from "next";
import { monthRange } from "@/lib/dates";
import { TransactionsScreen } from "@/features/transactions/transactions-screen";

export const metadata: Metadata = { title: "Giao dịch" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/** Mở được từ màn khác với bộ lọc sẵn, ví dụ /giao-dich?categoryId=1&month=2026-12 */
export default async function Page({ searchParams }: PageProps<"/giao-dich">) {
  const { month, categoryId, walletId } = await searchParams;
  // Màn khác gửi sang một tháng; bộ lọc của màn này tính theo khoảng ngày.
  const range = /^\d{4}-(0[1-9]|1[0-2])$/.test(first(month)) ? monthRange(first(month)) : { from: "", to: "" };
  return <TransactionsScreen initial={{ ...range, categoryId: first(categoryId), walletId: first(walletId) }} />;
}
