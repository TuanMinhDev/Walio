import type { Metadata } from "next";
import { EditTransactionScreen } from "@/features/transactions/form/edit-screen";

export const metadata: Metadata = { title: "Sửa giao dịch" };

export default async function Page({ params }: PageProps<"/giao-dich/[id]/sua">) {
  return <EditTransactionScreen id={Number((await params).id)} />;
}
