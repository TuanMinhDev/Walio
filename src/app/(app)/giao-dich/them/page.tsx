import type { Metadata } from "next";
import { AddTransactionScreen } from "@/features/transactions/form/add-screen";
import type { TransactionType } from "@/lib/types";

export const metadata: Metadata = { title: "Thêm giao dịch" };

const TYPES: Record<string, TransactionType> = { thu: "income", chuyen: "transfer" };

export default async function Page({ searchParams }: PageProps<"/giao-dich/them">) {
  const { loai } = await searchParams;
  return <AddTransactionScreen type={TYPES[String(loai)] ?? "expense"} />;
}
