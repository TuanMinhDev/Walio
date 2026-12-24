"use client";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Page } from "@/components/page";
import { LoadError, Loading } from "@/components/ui/empty";
import { api } from "@/lib/api";
import type { TransactionDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import type { TransactionInput } from "@/server/modules/transactions/schema";
import { FormData } from "./form-data";
import { TransactionForm } from "./transaction-form";

export function EditTransactionScreen({ id }: { id: number }) {
  const router = useRouter();
  const { data: t, error, refetch } = useQuery({ queryKey: ["transaction", id], queryFn: () => api.get<TransactionDto>(`/transactions/${id}`) });
  const save = useAction((input: TransactionInput) => api.put(`/transactions/${id}`, input), { done: "Đã lưu thay đổi", leaves: true, onDone: () => router.push("/giao-dich") });
  return (
    <Page title="Sửa giao dịch">
      {!t ? error ? <LoadError error={error} onRetry={refetch} /> : <Loading rows={6} /> : (
        <FormData keep={[t.wallet.id, t.toWallet?.id ?? 0]}>
          {({ wallets, categories }) => (
            <TransactionForm original={t} wallets={wallets} categories={categories} pending={save.pending} errorOf={save.errorOf} onSubmit={save.run}
              start={{
                type: t.type, amount: t.amount, date: t.date, note: t.note, icon: t.icon,
                walletId: t.wallet.id,
                toWalletId: t.toWallet?.id ?? wallets.find((w) => w.id !== t.wallet.id)?.id ?? 0,
                categoryId: t.category?.id ?? categories.find((c) => c.type === "expense" && c.parentId === null)?.id ?? 0,
              }} />
          )}
        </FormData>
      )}
    </Page>
  );
}
