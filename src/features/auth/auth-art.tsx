import { Wallet } from "lucide-react";
import { PatternDefs, Rosette } from "@/components/rosette";
import { WalletCard } from "@/components/wallet-card";

const SAMPLE = [
  { name: "Ngân hàng", type: "bank", balance: 18_520_000 },
  { name: "Tiền mặt", type: "cash", balance: 1_250_000 },
  { name: "Ví điện tử", type: "ewallet", balance: 642_000 },
  { name: "Tiết kiệm", type: "savings", balance: 28_000_000 },
] as const;

export function AuthArt() {
  return (
    <div className="relative flex min-h-[330px] flex-col justify-between gap-5 overflow-hidden bg-hero px-6 py-6 text-hero-ink lg:px-14 lg:py-11">
      <PatternDefs />
      <Rosette className="-bottom-[330px] -left-[260px] size-[900px] text-rosette opacity-35" />
      <Rosette className="-top-[140px] -right-[120px] size-[460px] text-rosette opacity-35" />
      <p className="relative flex items-center gap-2.5 text-[19px] font-semibold lg:text-[22px]"><Wallet aria-hidden className="size-5" />Sổ Thu Chi</p>
      <div aria-hidden className="relative mx-auto grid w-[280px] -rotate-[5deg] lg:my-auto lg:w-[min(400px,100%)]">
        {SAMPLE.map((wallet, i) => (
          <div key={wallet.name} className={i ? "-mt-[72px]" : undefined}><WalletCard wallet={wallet} index={i} /></div>
        ))}
      </div>
      <p className="relative max-w-[22em] text-lg leading-snug font-medium lg:text-[26px]">Ghi khoản chi trong vài giây. Biết tiền đi đâu, còn được tiêu bao nhiêu.</p>
    </div>
  );
}
