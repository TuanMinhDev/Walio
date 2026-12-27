"use client";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { ShortfallNote, useShortfallGuard } from "@/components/shortfall";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, MoneyInput } from "@/components/ui/field";
import { Meter } from "@/components/ui/meter";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { findShortfalls } from "@/lib/shortfall";
import type { DebtDto, DebtPaymentDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { useWallets } from "../wallets/use-wallets";
import { DebtStatus } from "./debt-card";
import { DEBT_TEXT } from "./use-debts";
import { WalletSelect } from "./wallet-select";

/** Chi tiết một khoản nợ: ghi lần trả, xem và xóa các lần trả, sửa hoặc xóa khoản nợ. */
export function DebtDetail({ debt, onEdit, onClose }: { debt: DebtDto; onEdit: () => void; onClose: () => void }) {
  const text = DEBT_TEXT[debt.direction];
  const [confirming, setConfirming] = useState(false);
  const remove = useAction(() => api.delete(`/debts/${debt.id}`), { done: "Đã xóa khoản nợ", onDone: onClose });
  return (
    <Dialog title={debt.person} onClose={onClose}>
      <div className="grid gap-2">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="text-mut">{debt.isSettled ? "Tổng khoản nợ" : "Còn lại"}</span><b className="tabular text-[26px] leading-tight">{formatMoney(debt.isSettled ? debt.amount : debt.remaining)}</b></p>
        <Meter spent={debt.paid} limit={debt.amount} status="ok" label={`${text.paid} của khoản ${debt.person}`} />
        <p className="tabular flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[14.5px] text-mut"><span>{text.paid} {formatMoney(debt.paid)} trên {formatMoney(debt.amount)}</span><DebtStatus debt={debt} /></p>
        <p className="text-[14.5px] text-mut">{text.start} {formatDate(debt.startDate)}{debt.wallet ? `, ${debt.direction === "borrowed" ? "tiền vào ví" : "tiền lấy từ ví"} ${debt.wallet.name}` : ", không gắn ví"}{debt.note ? `. ${debt.note}` : ""}</p>
      </div>
      {!debt.isSettled && <PaymentForm key={debt.remaining} debt={debt} />}
      {debt.payments.length > 0 && (
        <div>
          <h3 className="text-[15px] font-semibold">Các lần {debt.direction === "borrowed" ? "trả" : "thu"}</h3>
          <ul className="mt-1 divide-y divide-line">{debt.payments.map((p) => <li key={p.id}><PaymentRow debtId={debt.id} payment={p} /></li>)}</ul>
        </div>
      )}
      <div className="flex flex-wrap gap-2.5 border-t border-line pt-4">
        <Button variant="ghost" size="sm" onClick={onEdit}><Pencil aria-hidden />Sửa</Button>
        {confirming
          ? <Button variant="danger" size="sm" disabled={remove.pending} onClick={() => remove.run()}><Trash2 aria-hidden />Bấm lần nữa để xóa</Button>
          : <Button variant="dangerGhost" size="sm" onClick={() => setConfirming(true)}><Trash2 aria-hidden />Xóa khoản nợ</Button>}
        {confirming && <p className="w-full text-sm text-mut">Xóa khoản nợ thì các lần {debt.direction === "borrowed" ? "trả" : "thu"} cũng mất, số dư ví liên quan tính lại như chưa từng ghi.</p>}
      </div>
    </Dialog>
  );
}

function PaymentForm({ debt }: { debt: DebtDto }) {
  const today = useToday();
  const text = DEBT_TEXT[debt.direction];
  const [amount, setAmount] = useState(debt.remaining);
  const [date, setDate] = useState(today);
  const [walletId, setWallet] = useState(debt.wallet?.id ?? null);
  const send = useAction(() => api.post(`/debts/${debt.id}/payments`, { amount, date, walletId, note: "" }), { done: debt.direction === "borrowed" ? "Đã ghi lần trả" : "Đã ghi lần thu" });
  const tooMuch = amount > debt.remaining;
  // Trả nợ vay thì tiền ra khỏi ví; thu nợ cho mượn thì tiền vào, không cần báo.
  const { data: wallets } = useWallets();
  const [short] = debt.direction === "borrowed" ? findShortfalls([{ walletId, amount }], wallets ?? []) : [];
  const shortGuard = useShortfallGuard({ confirm: "Vẫn trả", verb: "Trả" });
  return (
    <form noValidate data-plain className="grid gap-3 rounded-2xl bg-soft p-3.5" onSubmit={(e) => { e.preventDefault(); shortGuard.guard(short ? [short] : [], () => send.run()); }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <MoneyInput label="Số tiền" value={amount} onValue={setAmount} error={tooMuch ? `Tối đa ${formatMoney(debt.remaining)}` : send.errorOf("amount")} />
        <Input label="Ngày" type="date" value={date} min={debt.startDate} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} error={send.errorOf("date")} />
      </div>
      <WalletSelect label={text.payWallet} value={walletId} onChange={setWallet} error={send.errorOf("walletId")}
        hint={debt.direction === "borrowed" ? "Số dư ví này giảm đúng bằng số tiền trả." : "Số dư ví này tăng đúng bằng số tiền nhận."} />
      {short && <ShortfallNote shortfall={short} />}
      <Button type="submit" disabled={send.pending || !amount || tooMuch}>{text.pay}</Button>
      {shortGuard.dialog}
    </form>
  );
}

function PaymentRow({ debtId, payment }: { debtId: number; payment: DebtPaymentDto }) {
  const remove = useAction(() => api.delete(`/debts/${debtId}/payments/${payment.id}`), { done: "Đã xóa" });
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="min-w-0 flex-1"><b className="tabular">{formatMoney(payment.amount)}</b><small className="block text-[13.5px] text-mut">{formatDate(payment.date)}{payment.wallet ? `, ví ${payment.wallet.name}` : ", không gắn ví"}</small></span>
      <button type="button" aria-label={`Xóa lần ${formatDate(payment.date)}, ${formatMoney(payment.amount)}`} disabled={remove.pending} onClick={() => remove.run()} className="grid size-11 place-items-center rounded-xl text-mut transition-colors hover:bg-danger-bg hover:text-danger disabled:opacity-50"><Trash2 aria-hidden className="size-[18px]" /></button>
    </div>
  );
}
