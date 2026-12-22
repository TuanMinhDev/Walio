import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { TransactionDto } from "@/lib/types";
import { TransactionTile } from "./category-icon";

export const signedAmount = ({ type, amount }: Pick<TransactionDto, "type" | "amount">) =>
  `${type === "expense" ? "−" : type === "income" ? "+" : ""}${formatMoney(amount)}`;
export const transactionTitle = (t: TransactionDto) => t.note || t.category?.name || "Chuyển ví";

export function TransactionRow({ transaction: t }: { transaction: TransactionDto }) {
  const detail = t.toWallet ? `${t.wallet.name} sang ${t.toWallet.name}` : `${t.category?.name ?? "Chưa phân loại"}, ${t.wallet.name.toLowerCase()}`;
  return (
    <span className="flex w-full items-center gap-3.5 py-[11px]">
      <TransactionTile transaction={t} />
      <span className="min-w-0 flex-1">
        <b className="block truncate leading-snug">{transactionTitle(t)}</b>
        <small className="block truncate text-[13.5px] text-mut">{detail}</small>
      </span>
      <span className={cn("tabular font-semibold whitespace-nowrap", t.type === "income" && "text-primary", t.type === "transfer" && "text-mut")}>{signedAmount(t)}</span>
    </span>
  );
}
