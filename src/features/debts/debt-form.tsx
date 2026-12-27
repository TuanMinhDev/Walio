"use client";
import { useState } from "react";
import { ShortfallNote, useShortfallGuard } from "@/components/shortfall";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, MoneyInput } from "@/components/ui/field";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import { findShortfalls } from "@/lib/shortfall";
import type { DebtDirection, DebtDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { useWallets } from "../wallets/use-wallets";
import { DEBT_TEXT } from "./use-debts";
import { WalletSelect } from "./wallet-select";

/** Ghi khoản nợ mới theo một chiều, hoặc sửa khoản đang có. */
export function DebtForm({ direction, debt, onClose }: { direction: DebtDirection; debt?: DebtDto; onClose: () => void }) {
  const today = useToday();
  const text = DEBT_TEXT[direction];
  const [person, setPerson] = useState(debt?.person ?? "");
  const [amount, setAmount] = useState(debt?.amount ?? 0);
  const [startDate, setStart] = useState(debt?.startDate ?? today);
  const [dueDate, setDue] = useState(debt?.dueDate ?? "");
  const [walletId, setWallet] = useState(debt?.wallet?.id ?? null);
  const [note, setNote] = useState(debt?.note ?? "");
  const body = { person, amount, startDate, dueDate: dueDate || null, walletId, note };
  const save = useAction(() => (debt ? api.patch(`/debts/${debt.id}`, body) : api.post("/debts", { ...body, direction })), { done: debt ? "Đã lưu khoản nợ" : "Đã ghi khoản nợ", onDone: onClose });
  // Cho mượn thì tiền ra khỏi ví; sửa khoản cũ thì gỡ số cũ ra trước.
  const { data: wallets } = useWallets();
  const [short] = direction === "lent" ? findShortfalls([{ walletId, amount }, { walletId: debt?.wallet?.id, amount: -(debt?.amount ?? 0) }], wallets ?? []) : [];
  const shortGuard = useShortfallGuard({ verb: "Cho mượn" });
  return (
    <Dialog title={debt ? "Sửa khoản nợ" : text.add} onClose={onClose}>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); shortGuard.guard(short ? [short] : [], () => save.run()); }}>
        <Input label={text.person} value={person} maxLength={80} autoComplete="off" placeholder={direction === "borrowed" ? "Tên người hoặc nơi cho vay" : "Tên người vay"} onChange={(e) => setPerson(e.target.value)} error={save.errorOf("person")} />
        <MoneyInput label="Số tiền" value={amount} onValue={setAmount} error={save.errorOf("amount")} hint={debt?.paid ? "Không nhỏ hơn phần đã trả" : undefined} />
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
          <Input label={text.start} type="date" value={startDate} min="2000-01-01" max={today} onChange={(e) => e.target.value && setStart(e.target.value)} error={save.errorOf("startDate")} />
          <Input label="Hẹn trả (nếu có)" type="date" value={dueDate} min={startDate} onChange={(e) => setDue(e.target.value)} error={save.errorOf("dueDate")} />
        </div>
        <WalletSelect label={text.wallet} value={walletId} onChange={setWallet} keep={debt?.wallet?.id} error={save.errorOf("walletId")}
          hint={direction === "borrowed" ? "Số dư ví này tăng đúng bằng số tiền vay." : "Số dư ví này giảm đúng bằng số tiền cho vay."} />
        {short && <ShortfallNote shortfall={short} />}
        <Input label="Ghi chú" value={note} maxLength={255} autoComplete="off" placeholder={direction === "borrowed" ? "Ví dụ: trả góp điện thoại" : "Ví dụ: ứng tiền vé"} onChange={(e) => setNote(e.target.value)} error={save.errorOf("note")} />
        <Button type="submit" disabled={save.pending || !amount || !person.trim()}>{debt ? "Lưu khoản nợ" : text.add}</Button>
      </form>
      {shortGuard.dialog}
    </Dialog>
  );
}
