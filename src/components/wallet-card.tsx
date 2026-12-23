import { Banknote, CreditCard, Landmark, PiggyBank, Smartphone, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { WalletDto, WalletType } from "@/lib/types";
import { Rosette, Waves } from "./rosette";

export const WALLET_TYPES: Record<WalletType, { name: string; icon: LucideIcon }> = {
  cash: { name: "Tiền mặt", icon: Banknote },
  bank: { name: "Tài khoản ngân hàng", icon: Landmark },
  ewallet: { name: "Ví điện tử", icon: Smartphone },
  savings: { name: "Tiết kiệm", icon: PiggyBank },
  other: { name: "Ví khác", icon: CreditCard },
};
const TONES = ["bg-w1 text-w1-ink", "bg-w2 text-w2-ink", "bg-w3 text-w3-ink", "bg-w4 text-w4-ink inset-ring-[1.5px] inset-ring-w4-line"];
/** Phần thẻ còn lộ ra khi bị thẻ sau đè lên: vừa một dòng tên và số dư. */
const OVERLAP = "-mt-[64px]";

type Wallet = Pick<WalletDto, "name" | "type" | "balance">;

/** Một thẻ ví kiểu tờ tiền: hoa văn chìm, icon nét mảnh, tên và số dư trên một dòng, loại ví ở góc dưới. */
export function WalletCard({ wallet, index }: { wallet: Wallet; index: number }) {
  const { name: typeName, icon: Icon } = WALLET_TYPES[wallet.type];
  const showType = wallet.name.trim().toLowerCase() !== typeName.toLowerCase();
  return (
    <div className={cn("relative isolate flex h-[136px] w-full flex-col overflow-hidden rounded-[18px] px-[18px] pt-[21px] pb-[15px] shadow-[0_-6px_16px_#0a143033]", TONES[index % TONES.length])}>
      <Rosette className="-top-[30px] -right-[56px] -z-10 size-[240px] opacity-30" />
      <Waves className="inset-x-0 bottom-0 -z-10 h-4/5 w-full opacity-20" />
      <span className="flex min-w-0 items-center gap-[11px] text-[16px]">
        <Icon aria-hidden className="size-[23px] shrink-0" strokeWidth={1.7} />
        <span className="truncate font-medium">{wallet.name}</span>
        <b className="tabular ml-auto text-[17.5px] whitespace-nowrap">{formatMoney(wallet.balance)}</b>
      </span>
      {showType && <span className="mt-auto text-[13px] opacity-85">{typeName}</span>}
    </div>
  );
}

/** Các thẻ chồng lên nhau, chỉ lộ tên và số dư. Thẻ cuối hiện đủ. Có onSelect thì mỗi thẻ là một nút. */
export function WalletStack<W extends Wallet>({ wallets, onSelect }: { wallets: W[]; onSelect?: (wallet: W) => void }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)]">
      {wallets.map((wallet, i) => {
        const card = <WalletCard wallet={wallet} index={i} />;
        return (
          <div key={i} className={i ? OVERLAP : undefined}>
            {onSelect ? <button type="button" aria-label={`Sửa ví ${wallet.name}`} onClick={() => onSelect(wallet)} className="block w-full rounded-[18px] text-left transition-transform hover:-translate-y-1">{card}</button> : card}
          </div>
        );
      })}
    </div>
  );
}
