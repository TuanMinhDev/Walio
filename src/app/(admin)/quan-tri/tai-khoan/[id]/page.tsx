import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountDetailScreen } from "@/features/admin/account-detail";

export const metadata: Metadata = { title: "Người dùng" };

export default async function Page({ params }: PageProps<"/quan-tri/tai-khoan/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <AccountDetailScreen id={id} />;
}
