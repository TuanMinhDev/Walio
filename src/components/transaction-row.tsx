import { Mic, ScanText } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { TransactionDto } from "@/lib/types";
import { TransactionTile } from "./category-icon";

export const signedAmount = ({ type, amount }: Pick<TransactionDto, "type" | "amount">) =>
  `${type === "expense" ? "−" : type === "income" ? "+" : ""}${formatMoney(amount)}`;
export const transactionTitle = (t: TransactionDto) => t.note || t.category?.name || "Chuyển ví";

/** Dấu nhỏ cho giao dịch ghi bằng giọng nói hoặc ảnh hóa đơn. */
const SOURCE_MARKS = {
  voice: { icon: Mic, label: "Ghi bằng giọng nói" },
  ocr: { icon: ScanText, label: "Ghi từ ảnh hóa đơn" },
} as const;

export function TransactionRow({ transaction: t }: { transaction: TransactionDto }) {
  const detail = t.toWallet ? `${t.wallet.name} sang ${t.toWallet.name}` : `${t.category?.name ?? "Chưa phân loại"}, ${t.wallet.name.toLowerCase()}`;
  const mark = t.source === "voice" || t.source === "ocr" ? SOURCE_MARKS[t.source] : null;
  return (
    <span className="flex w-full items-center gap-3.5 py-[11px]">
      <TransactionTile transaction={t} />
      <span className="min-w-0 flex-1">
        <b className="block truncate leading-snug">{transactionTitle(t)}</b>
        <small className="block truncate text-[13.5px] text-mut">{detail}</small>
      </span>
      {mark && <mark.icon role="img" aria-label={mark.label} className="size-4 shrink-0 text-mut" />}
      <span className={cn("tabular font-semibold whitespace-nowrap", t.type === "income" && "text-income", t.type === "transfer" && "text-mut")}>{signedAmount(t)}</span>
    </span>
  );
}
