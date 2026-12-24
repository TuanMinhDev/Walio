import { Mic, ScanText } from "lucide-react";
import { categoryLabel } from "@/lib/category-tree";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { TransactionDto } from "@/lib/types";
import { TransactionTile } from "./category-icon";
import { Sticker } from "./sticker";

export const signedAmount = ({ type, amount }: Pick<TransactionDto, "type" | "amount">) =>
  `${type === "expense" ? "−" : type === "income" ? "+" : ""}${formatMoney(amount)}`;
export const transactionTitle = (t: TransactionDto) => t.note || t.category?.name || "Chuyển ví";

/** Chữ ngắn cho giao dịch gắn mục tiêu tiết kiệm. */
export const GOAL_KIND_TEXT = { deposit: "Góp", withdraw: "Rút", purchase: "Mua" } as const;

/** Nhãn nhỏ "Góp · iPhone 17" cho giao dịch thuộc một mục tiêu tiết kiệm. */
export function GoalChip({ goal }: { goal: NonNullable<TransactionDto["goal"]> }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-tint py-0.5 pr-2 pl-1 text-[12.5px] leading-tight font-semibold text-strong">
      <Sticker name={goal.icon} size={16} />
      <span className="truncate">{goal.kind ? `${GOAL_KIND_TEXT[goal.kind]} · ` : ""}{goal.name}</span>
    </span>
  );
}

/** Dấu nhỏ cho giao dịch ghi bằng giọng nói hoặc ảnh hóa đơn. */
const SOURCE_MARKS = {
  voice: { icon: Mic, label: "Ghi bằng giọng nói" },
  ocr: { icon: ScanText, label: "Ghi từ ảnh hóa đơn" },
} as const;

/** Danh mục ở dòng phụ. Tên khoản đã là tên danh mục phụ (ví dụ "Trà sữa") thì chỉ ghi danh mục chính cho khỏi lặp. */
function categoryText(t: TransactionDto) {
  if (!t.category) return "Chưa phân loại";
  const repeats = t.category.parent && transactionTitle(t).toLowerCase() === t.category.name.toLowerCase();
  return repeats ? t.category.parent!.name : categoryLabel(t.category);
}

export function TransactionRow({ transaction: t }: { transaction: TransactionDto }) {
  const detail = t.toWallet ? `${t.wallet.name} sang ${t.toWallet.name}` : `${categoryText(t)}, ${t.wallet.name.toLowerCase()}`;
  const mark = t.source === "voice" || t.source === "ocr" ? SOURCE_MARKS[t.source] : null;
  return (
    <span className="flex w-full items-center gap-3.5 py-[11px]">
      <TransactionTile transaction={t} />
      <span className="min-w-0 flex-1">
        <b className="block truncate leading-snug">{transactionTitle(t)}</b>
        <small className="block truncate text-[13.5px] text-mut">{detail}</small>
        {t.goal && <span className="mt-1 flex"><GoalChip goal={t.goal} /></span>}
      </span>
      {mark && <mark.icon role="img" aria-label={mark.label} className="size-4 shrink-0 text-mut" />}
      <span className={cn("tabular font-semibold whitespace-nowrap", t.type === "income" && "text-income", t.type === "transfer" && "text-mut")}>{signedAmount(t)}</span>
    </span>
  );
}
