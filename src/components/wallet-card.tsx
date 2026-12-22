import { CreditCard, Landmark, PiggyBank, Smartphone, Wallet, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { WalletDto, WalletType } from "@/lib/types";
import { FitMoney } from "./fit-money";
import { Sticker } from "./sticker";

export const WALLET_TYPES: Record<WalletType, { name: string; icon: LucideIcon; sticker: string }> = {
  cash: { name: "Tiền mặt", icon: Wallet, sticker: "ui-cash" },
  bank: { name: "Tài khoản ngân hàng", icon: Landmark, sticker: "ui-bank" },
  ewallet: { name: "Ví điện tử", icon: Smartphone, sticker: "phone" },
  savings: { name: "Tiết kiệm", icon: PiggyBank, sticker: "piggy" },
  other: { name: "Ví khác", icon: CreditCard, sticker: "ui-card" },
};
const TONES = ["bg-w1 text-w1-ink", "bg-w2 text-w2-ink", "bg-w3 text-w3-ink", "bg-w4 text-w4-ink inset-ring-[1.5px] inset-ring-w4-line"];
const SHAPES = {
  // Thẻ rời ở màn Ví.
  big: "min-h-[148px] p-5 shadow-[0_16px_30px_-18px_#0f172a66]",
  // Thẻ nhỏ trong dải ví ở Tổng quan.
  chip: "min-h-[112px] p-4 shadow-[0_12px_24px_-18px_#0f172a66]",
  // Thẻ xếp chồng ở màn đăng nhập.
  stack: "h-[122px] px-5 py-[18px] shadow-[0_-6px_18px_#1a1a3a24]",
};

type Props = { wallet: Pick<WalletDto, "name" | "type" | "balance">; index: number; big?: boolean; chip?: boolean };

export function WalletCard({ wallet, index, big, chip }: Props) {
  const { name: typeName, sticker } = WALLET_TYPES[wallet.type];
  const shape = big ? "big" : chip ? "chip" : "stack";
  const showType = big && wallet.name.trim().toLowerCase() !== typeName.toLowerCase();
  return (
    <div className={cn("relative isolate flex w-full flex-col overflow-hidden rounded-[22px]", TONES[index % TONES.length], SHAPES[shape])}>
      {/* Ánh sáng chéo và một quầng tròn cho thẻ có chiều sâu. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(135deg,#ffffff40_0%,#ffffff00_45%,#0000001f_100%)]" />
      <span aria-hidden className="pointer-events-none absolute -right-10 -bottom-14 -z-10 size-40 rounded-full bg-white/15" />
      <span className="flex min-w-0 items-center gap-2.5 text-[15px]">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/25 ring-1 ring-white/30"><Sticker name={sticker} size={22} /></span>
        <span className="truncate font-medium">{wallet.name}</span>
        {shape === "stack" && <b className="tabular ml-auto text-lg whitespace-nowrap">{formatMoney(wallet.balance)}</b>}
      </span>
      {shape !== "stack" && <FitMoney amount={wallet.balance} max={big ? 26 : 21} className="mt-auto pt-3 font-semibold tracking-tight" />}
      {showType && <span className="mt-0.5 text-[13.5px] opacity-80">{typeName}</span>}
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
