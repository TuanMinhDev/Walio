"use client";
import { Sticker } from "@/components/sticker";
import { TextButton } from "@/components/ui/button";
import { WALLET_TYPES } from "@/components/wallet-card";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { SmartDraft, WalletDto } from "@/lib/types";

type Props = {
  /** Các khoản đang được hỏi ví (câu nói không nhắc ví). */
  asked: SmartDraft[];
  /** Tổng số khoản trong lần này, để biết có khoản nào đã tự có ví. */
  total: number;
  wallets: WalletDto[];
  /** Ví đã chọn qua câu hỏi này. Có rồi thì thu lại thành một dòng, bấm Đổi để mở lại. */
  picked: WalletDto | null;
  open: boolean;
  onPick: (walletId: number) => void;
  onReopen: () => void;
  /** Câu hỏi riêng, ví dụ cho hóa đơn. */
  title?: string;
};

const verbOf = (asked: SmartDraft[]) =>
  asked.every((d) => d.type === "income") ? "nhận tiền vào" : asked.every((d) => d.type === "expense") ? "trả bằng" : "dùng";

function question(asked: SmartDraft[], total: number) {
  const verb = verbOf(asked);
  if (asked.length < total) {
    return {
      title: asked.length === 1 ? `${asked[0].note || "Khoản này"} ${verb} ví nào?` : `${asked.length} khoản chưa có ví, bạn chọn giúp nhé`,
      sub: "Các khoản còn lại đã nói ví nên không hỏi lại",
    };
  }
  return {
    title: verb === "dùng" ? "Các khoản này dùng ví nào?" : `Bạn ${verb} ví nào?`,
    sub: total > 1 ? `Câu nói chưa nhắc ví, bạn chọn một ví cho ${total} khoản này` : "Câu nói chưa nhắc ví, bạn chọn giúp nhé",
  };
}

/**
 * Hỏi ví khi câu nói hoặc hóa đơn không nhắc cách trả. Bấm một ví là áp cho mọi khoản đang trống ví.
 * Mỗi ví hiện kèm số dư; ví không đủ cho các khoản này thì số dư hiện màu vàng.
 */
export function WalletAsk({ asked, total, wallets, picked, open, onPick, onReopen, title }: Props) {
  if (!asked.length) return null;
  if (picked && !open) {
    const PickedIcon = WALLET_TYPES[picked.type].icon;
    return (
      <div className="flex items-center gap-2.5 rounded-2xl bg-good-bg px-4 py-3 text-[15px]">
        <PickedIcon aria-hidden className="size-5 shrink-0 text-good" />
        <p className="min-w-0 flex-1">{verbOf(asked) === "nhận tiền vào" ? "Nhận vào" : "Trả bằng"} <b>{picked.name}</b> · {picked.balance < 0 ? `đang âm ${formatMoney(-picked.balance)}` : `còn ${formatMoney(picked.balance)}`}</p>
        <TextButton onClick={onReopen}>Đổi</TextButton>
      </div>
    );
  }
  const spend = asked.reduce((sum, d) => sum + (d.type === "expense" ? d.amount : 0), 0);
  const q = question(asked, total);
  return (
    <section aria-label="Chọn ví" className="grid animate-pop gap-3 rounded-[20px] bg-white p-3.5 ring-2 ring-primary shadow-[0_14px_30px_-18px_var(--primary)]">
      <div className="flex items-center gap-3">
        <Sticker name="ui-wallet" size={34} />
        <div className="min-w-0">
          <h3 className="font-semibold">{title ?? q.title}</h3>
          <p className="text-[13.5px] leading-snug text-mut">{title ? "Bấm một ví, trước khi lưu vẫn đổi lại được" : q.sub}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {wallets.map((w) => {
          const Icon = WALLET_TYPES[w.type].icon;
          const low = spend > 0 && w.balance < spend;
          return (
            <button key={w.id} type="button" onClick={() => onPick(w.id)} aria-pressed={picked?.id === w.id}
              className={cn("flex min-h-14 min-w-0 items-center gap-2.5 rounded-2xl bg-soft px-3 py-2 text-left inset-ring-1 inset-ring-line transition-colors hover:bg-tint",
                picked?.id === w.id && "bg-tint inset-ring-2 inset-ring-primary")}>
              <Icon aria-hidden className="size-5 shrink-0 text-strong" />
              <span className="grid min-w-0">
                <b className="truncate text-[14.5px]">{w.name}</b>
                <span className={cn("tabular text-[13px]", low ? "font-medium text-warn" : "text-mut")}>{formatMoney(w.balance)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
