"use client";
import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";
import { ShortfallNote, useShortfallGuard } from "@/components/shortfall";
import { Button } from "@/components/ui/button";
import { MoneyInput, Select } from "@/components/ui/field";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import { findShortfalls } from "@/lib/shortfall";
import type { WalletDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";

export function TransferForm({ wallets }: { wallets: WalletDto[] }) {
  const today = useToday();
  const [from, setFrom] = useState(wallets[0].id);
  const [to, setTo] = useState(wallets[1].id);
  const [amount, setAmount] = useState(0);
  const send = useAction(() => api.post("/transactions", { type: "transfer", amount, date: today, note: "", walletId: from, toWalletId: to }), { done: "Đã chuyển tiền", onDone: () => setAmount(0) });
  const options = wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>);
  const [short] = findShortfalls([{ walletId: from, amount }], wallets);
  const shortGuard = useShortfallGuard({ confirm: "Vẫn chuyển", verb: "Chuyển" });
  const swap = () => { setFrom(to); setTo(from); };
  return (
    <form noValidate className="grid gap-[18px]" onSubmit={(e) => { e.preventDefault(); shortGuard.guard(short ? [short] : [], () => send.run()); }}>
      <h2>Chuyển tiền giữa các ví</h2>
      <div className="grid grid-cols-[minmax(0,1fr)_36px_minmax(0,1fr)] items-end gap-1 sm:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)] sm:gap-1.5">
        <Select label="Từ ví" value={from} onChange={(e) => { const id = Number(e.target.value); if (id === to) setTo(from); setFrom(id); }}>{options}</Select>
        <button type="button" aria-label="Đổi chiều chuyển" onClick={swap} className="grid h-12 place-items-center rounded-xl text-primary transition-[background-color,rotate] duration-300 hover:rotate-180 hover:bg-tint"><ArrowLeftRight className="size-5" /></button>
        <Select label="Sang ví" value={to} onChange={(e) => { const id = Number(e.target.value); if (id === from) setFrom(to); setTo(id); }}>{options}</Select>
      </div>
      <MoneyInput label="Số tiền" value={amount} onValue={setAmount} error={send.errorOf("amount")} />
      {short && <ShortfallNote shortfall={short} />}
      <Button type="submit" disabled={send.pending || !amount}>Chuyển tiền</Button>
      {shortGuard.dialog}
    </form>
  );
}
