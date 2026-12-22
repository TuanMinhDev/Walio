import { CreditCard, Landmark, PiggyBank, Smartphone, Wallet, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { FitMoney } from "./fit-money";
import { formatMoney } from "@/lib/money";
import type { WalletDto, WalletType } from "@/lib/types";
import { Rosette, Waves } from "./rosette";

export const WALLET_TYPES: Record<WalletType, { name: string; icon: LucideIcon }> = {
  cash: { name: "Tiền mặt", icon: Wallet },
  bank: { name: "Tài khoản ngân hàng", icon: Landmark },
  ewallet: { name: "Ví điện tử", icon: Smartphone },
  savings: { name: "Tiết kiệm", icon: PiggyBank },
  other: { name: "Ví khác", icon: CreditCard },
};
const TONES = ["bg-w1 text-w1-ink", "bg-w2 text-w2-ink", "bg-w3 text-w3-ink", "bg-w4 text-w4-ink inset-ring-[1.5px] inset-ring-w4-line"];

type Props = { wallet: Pick<WalletDto, "name" | "type" | "balance">; index: number; big?: boolean };

/** Thẻ ví kiểu tờ tiền. big: thẻ rời ở màn Ví, còn lại là thẻ xếp chồng. */
export function WalletCard({ wallet, index, big }: Props) {
  const { name: typeName, icon: Icon } = WALLET_TYPES[wallet.type];
  const showType = wallet.name.trim().toLowerCase() !== typeName.toLowerCase();
  return (
    <div className={cn("relative flex w-full flex-col overflow-hidden rounded-[14px]", TONES[index % TONES.length], big ? "aspect-[1.72] p-4 sm:p-5" : "h-[122px] px-5 py-[18px] shadow-[0_-4px_16px_#1a1a3a1c]")}>
      <Rosette className={cn("size-[210px] opacity-25", big ? "-right-[70px] -bottom-[90px]" : "-top-[26px] -right-[46px]")} />
      <Waves className="inset-x-0 bottom-0 h-3/4 w-full opacity-[.18]" />
      <span className="relative flex min-w-0 items-center gap-2.5 text-[15px]">
        <Icon aria-hidden className="size-5 shrink-0" />
        <span className="truncate">{wallet.name}</span>
        {!big && <b className="tabular ml-auto text-lg whitespace-nowrap">{formatMoney(wallet.balance)}</b>}
      </span>
      {big && <FitMoney amount={wallet.balance} max={25} className="relative mt-2 font-semibold tracking-tight sm:mt-3" />}
      {showType && <span className="relative mt-auto hidden text-[13.5px] opacity-90 sm:block">{typeName}</span>}
    </div>
  );
}

/** Các thẻ chồng lên nhau, chỉ lộ tên và số dư. Thẻ cuối hiện đủ. */
export function WalletStack({ wallets }: { wallets: Props["wallet"][] }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)]">
      {wallets.map((wallet, i) => (
        <div key={i} className={i ? "-mt-[58px]" : undefined}><WalletCard wallet={wallet} index={i} /></div>
      ))}
    </div>
  );
}
