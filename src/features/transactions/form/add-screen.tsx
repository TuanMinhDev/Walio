"use client";
import { useRouter } from "next/navigation";
import { Page } from "@/components/page";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import type { TransactionType } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import type { TransactionInput } from "@/server/modules/transactions/schema";
import { FormData } from "./form-data";
import { TransactionForm } from "./transaction-form";

export function AddTransactionScreen({ type }: { type: TransactionType }) {
  const router = useRouter();
  const today = useToday();
  const save = useAction((input: TransactionInput) => api.post("/transactions", input), { done: "Đã lưu giao dịch", leaves: true, onDone: () => router.push("/giao-dich") });
  return (
    <Page title="Thêm giao dịch">
      <FormData>
        {({ wallets, categories }) => (
          <TransactionForm key={type} wallets={wallets} categories={categories} pending={save.pending} errorOf={save.errorOf} onSubmit={save.run}
            start={{
              type: type === "transfer" && wallets.length < 2 ? "expense" : type,
              amount: 0, date: today, note: "", icon: null,
              walletId: wallets[0].id,
              toWalletId: wallets[1]?.id ?? 0,
              categoryId: categories.find((c) => c.type === (type === "income" ? "income" : "expense") && c.parentId === null)?.id ?? 0,
            }} />
        )}
      </FormData>
    </Page>
  );
}
