"use client";
import { ShoppingBag } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { CategoryOptions } from "@/components/category-options";
import { Confetti } from "@/components/confetti";
import { ShortfallNote, useShortfallGuard } from "@/components/shortfall";
import { Sticker } from "@/components/sticker";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { Input, MoneyInput, Select } from "@/components/ui/field";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { isGoalIcon } from "@/lib/goals";
import { formatMoney } from "@/lib/money";
import { findShortfalls } from "@/lib/shortfall";
import type { GoalDto, GoalEntryKind } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { useCategories } from "../settings/use-categories";
import { useWallets } from "../wallets/use-wallets";
import { ENTRY_TEXT } from "./use-goals";

/** Góp, rút hoặc ghi đã mua cho một mục tiêu. Góp mà đủ tiền thì chuyển sang thiệp chúc mừng. */
export function MoneySheet({ goal, kind: firstKind, onClose }: { goal: GoalDto; kind: GoalEntryKind; onClose: () => void }) {
  const [kind, setKind] = useState(firstKind);
  const [reached, setReached] = useState(false);
  if (reached) return <GoalReached goal={goal} onBuy={() => { setReached(false); setKind("purchase"); }} onClose={onClose} />;
  return <EntryForm key={kind} goal={goal} kind={kind} onClose={onClose} onReached={() => setReached(true)} />;
}

function EntryForm({ goal, kind, onClose, onReached }: { goal: GoalDto; kind: GoalEntryKind; onClose: () => void; onReached: () => void }) {
  const today = useToday();
  const text = ENTRY_TEXT[kind];
  const holder = goal.wallet?.id;
  const { data: wallets } = useWallets();
  const { data: categories } = useCategories();
  // Góp và rút cần ví khác ví giữ tiền. Mua thì mặc định trả bằng chính ví giữ tiền.
  const choices = wallets?.filter((w) => !w.isArchived && (kind === "purchase" || w.id !== holder)) ?? [];
  const fallbackWallet = kind === "purchase" ? holder : [...choices].sort((a, b) => b.balance - a.balance)[0]?.id;
  const expenses = categories?.filter((c) => c.type === "expense") ?? [];
  const fallbackCategory = (expenses.find((c) => c.parentId === null && c.name.toLowerCase() === "mua sắm") ?? expenses[0])?.id;

  const [amount, setAmount] = useState(kind === "deposit" ? (goal.perMonth ?? 0) : kind === "purchase" ? goal.target : 0);
  const [walletPick, setWallet] = useState<number | null>(null);
  const [categoryPick, setCategory] = useState<number | null>(null);
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const walletId = walletPick ?? fallbackWallet ?? null;
  const categoryId = categoryPick ?? fallbackCategory ?? null;

  const send = useAction(() => api.post(`/goals/${goal.id}/entries`, { kind, amount, date, note, walletId, ...(kind === "purchase" ? { categoryId } : {}) }), {
    done: kind === "purchase" ? `Đã ghi mua ${goal.name}` : `${text.done} ${formatMoney(amount)}`,
    onDone: () => (kind === "deposit" && goal.saved < goal.target && goal.saved + amount >= goal.target ? onReached() : onClose()),
  });
  const tooMuch = kind === "withdraw" && amount > goal.saved;
  // Góp và mua lấy tiền từ ví đang chọn; rút thì đã chặn theo số tiền mục tiêu đang có.
  const [short] = kind === "withdraw" ? [] : findShortfalls([{ walletId, amount }], wallets ?? []);
  const shortGuard = useShortfallGuard(kind === "purchase" ? { confirm: "Vẫn ghi", verb: "Trả" } : { confirm: "Vẫn góp", verb: "Góp" });
  const suggestions = kind === "deposit" ? [...new Set([goal.perMonth, goal.left, 500_000, 1_000_000].filter((n): n is number => Boolean(n)))].slice(0, 4) : [];
  const holderName = goal.wallet?.name ?? "giữ tiền";
  const walletHint = { deposit: `Tiền chuyển từ ví này sang ví ${holderName}.`, withdraw: `Tiền chuyển từ ví ${holderName} về ví này.`, purchase: "Ghi một khoản chi từ ví này." }[kind];

  return (
    <ActionSheet title={kind === "purchase" ? `Đã mua ${goal.name}` : `${text.title} ${goal.name}`} onClose={onClose}
      footer={<Button type="submit" form="goal-money" className="w-full" disabled={send.pending || !amount || tooMuch || !walletId || (kind === "purchase" && !categoryId)}>
        {kind === "purchase" ? `Ghi đã mua ${formatMoney(amount)}` : `${text.verb} ${formatMoney(amount)}`}
      </Button>}>
      <form id="goal-money" noValidate data-plain className="grid gap-4" onSubmit={(e) => { e.preventDefault(); shortGuard.guard(short ? [short] : [], () => send.run()); }}>
        <p className="tabular text-[15px] text-mut">Đang có <b className="text-ink">{formatMoney(goal.saved)}</b> trên {formatMoney(goal.target)}</p>
        <div>
          <MoneyInput label={kind === "purchase" ? "Giá mua" : "Số tiền"} value={amount} onValue={setAmount}
            error={tooMuch ? `Mục tiêu chỉ đang có ${formatMoney(goal.saved)}` : send.errorOf("amount")} />
          {suggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((n) => (
                <button key={n} type="button" onClick={() => setAmount(n)} aria-pressed={n === amount}
                  className={cn("tabular min-h-9 rounded-full px-3 text-[13.5px] font-medium transition-colors", n === amount ? "bg-tint font-semibold text-strong" : "bg-soft text-mut hover:text-ink")}>
                  {formatMoney(n)}{n === goal.perMonth ? " · mỗi tháng cần" : n === goal.left ? " · đủ luôn" : ""}
                </button>
              ))}
            </div>
          )}
        </div>
        <Select label={text.wallet} value={walletId ?? ""} onChange={(e) => setWallet(Number(e.target.value))} hint={walletHint}
          error={send.errorOf("walletId") ?? send.errorOf("toWalletId")}>
          {!choices.length && <option value="">Chưa có ví khác, bạn thêm ví ở trang Ví</option>}
          {choices.map((w) => <option key={w.id} value={w.id}>{w.name} · {formatMoney(w.balance)}</option>)}
        </Select>
        {short && <ShortfallNote shortfall={short} />}
        {kind === "purchase" && (
          <Select label="Danh mục" value={categoryId ?? ""} onChange={(e) => setCategory(Number(e.target.value))} error={send.errorOf("categoryId")}>
            <CategoryOptions categories={expenses} />
          </Select>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Ngày" type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} error={send.errorOf("date")} />
          <Input label="Ghi chú (không bắt buộc)" value={note} maxLength={255} placeholder={kind === "purchase" ? `Mua ${goal.name}` : `${text.title} ${goal.name}`} onChange={(e) => setNote(e.target.value)} error={send.errorOf("note")} />
        </div>
      </form>
      {shortGuard.dialog}
    </ActionSheet>
  );
}

/** Thiệp chúc mừng khi lần góp vừa rồi làm mục tiêu đủ tiền. */
function GoalReached({ goal, onBuy, onClose }: { goal: GoalDto; onBuy: () => void; onClose: () => void }) {
  return (
    <ActionSheet title="Đủ tiền rồi" onClose={onClose}
      footer={<div className="grid gap-2"><Button className="w-full" onClick={onBuy}><ShoppingBag aria-hidden />Ghi đã mua</Button><Button variant="ghost" className="w-full" onClick={onClose}>Để sau</Button></div>}>
      <div className="relative grid justify-items-center gap-3 pt-4 pb-2 text-center">
        <Confetti />
        <motion.span initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12, delay: 0.15 }} className="relative flex items-end gap-1">
          <motion.span animate={{ y: [0, -10, 0] }} transition={{ duration: 2, repeat: Infinity }}><Sticker name="party" size={52} /></motion.span>
          <Sticker name={isGoalIcon(goal.icon) ? goal.icon : "piggy"} size={96} />
        </motion.span>
        <h3 className="relative text-[24px] leading-tight">Đủ tiền mua {goal.name} rồi!</h3>
        <p className="relative max-w-[26em] text-[16px] leading-relaxed text-mut">
          Bạn đã để dành đủ <b className="tabular text-ink">{formatMoney(goal.target)}</b>. Mua xong thì bấm Ghi đã mua để app ghi khoản chi và cất mục tiêu sang phần Đã mua.
        </p>
      </div>
    </ActionSheet>
  );
}
