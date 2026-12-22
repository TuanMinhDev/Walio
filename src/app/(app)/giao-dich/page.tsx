import type { Metadata } from "next";
import { TransactionsScreen } from "@/features/transactions/transactions-screen";

export const metadata: Metadata = { title: "Giao dịch" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/** Mở được từ màn khác với bộ lọc sẵn, ví dụ /giao-dich?categoryId=1&month=2026-12 */
export default async function Page({ searchParams }: PageProps<"/giao-dich">) {
  const { month, categoryId, walletId } = await searchParams;
  return <TransactionsScreen initial={{ month: first(month), categoryId: first(categoryId), walletId: first(walletId) }} />;
}
