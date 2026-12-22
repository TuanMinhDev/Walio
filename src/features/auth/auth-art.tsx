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
    <div className="hero-bg relative isolate flex min-h-[330px] flex-col justify-between gap-5 overflow-hidden rounded-b-[32px] px-6 py-6 text-hero-ink lg:rounded-none lg:px-14 lg:py-11">
      <PatternDefs />
      <span aria-hidden className="animate-float pointer-events-none absolute -top-24 right-[6%] -z-10 size-80 rounded-full bg-glow/35 blur-3xl" />
      <span aria-hidden className="animate-float pointer-events-none absolute -bottom-32 -left-20 -z-10 size-96 rounded-full bg-hero-2/45 blur-3xl [animation-delay:-7s]" />
      <Rosette className="-bottom-[330px] -left-[260px] -z-10 size-[900px] text-rosette opacity-30" />
      <Rosette className="-top-[140px] -right-[120px] -z-10 size-[460px] text-rosette opacity-30" />
      <p className="relative flex items-center gap-2.5 text-[19px] font-semibold lg:text-[22px]"><Wallet aria-hidden className="size-5" />Quản Lý Chi Tiêu</p>
      <div aria-hidden className="animate-rise relative mx-auto grid w-[280px] -rotate-[5deg] drop-shadow-[0_24px_30px_#0f172a40] lg:my-auto lg:w-[min(400px,100%)]">
        {SAMPLE.map((wallet, i) => (
          <div key={wallet.name} className={i ? "-mt-[72px]" : undefined}><WalletCard wallet={wallet} index={i} /></div>
        ))}
      </div>
      <p className="relative max-w-[22em] text-lg leading-snug font-medium lg:text-[26px]">Ghi khoản chi trong vài giây. Biết tiền đi đâu, còn được tiêu bao nhiêu.</p>
    </div>
  );
}
