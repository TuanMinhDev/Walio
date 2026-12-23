"use client";
import { useState } from "react";
import { Sticker } from "@/components/sticker";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button, TextButton } from "@/components/ui/button";
import { Input, MoneyInput, Select } from "@/components/ui/field";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { GOAL_ICONS, goalPlan, isGoalIcon, type GoalIconName } from "@/lib/goals";
import { formatMoney } from "@/lib/money";
import type { GoalDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { useWallets } from "../wallets/use-wallets";

/** Giá trị của ô chọn ví khi muốn tạo ví Tiết kiệm mới. */
const NEW_WALLET = "new";

/** Tạo hoặc sửa mục tiêu. Có goal là sửa. */
export function GoalForm({ goal, onClose }: { goal?: GoalDto; onClose: () => void }) {
  const today = useToday();
  const { data: wallets } = useWallets();
  const [name, setName] = useState(goal?.name ?? "");
  const [icon, setIcon] = useState<GoalIconName>(goal && isGoalIcon(goal.icon) ? goal.icon : "phone");
  const [target, setTarget] = useState(goal?.target ?? 0);
  const [start, setStart] = useState(goal?.start ?? 0);
  const [deadline, setDeadline] = useState(goal?.deadline ?? "");
  const [note, setNote] = useState(goal?.note ?? "");
  const choices = wallets?.filter((w) => !w.isArchived || w.id === goal?.wallet?.id) ?? [];
  // Mặc định giữ tiền ở ví Tiết kiệm đầu tiên; chưa có thì tạo ví mới.
  const firstSavings = choices.find((w) => w.type === "savings")?.id;
  const [walletPick, setWallet] = useState<string | null>(goal?.wallet ? String(goal.wallet.id) : null);
  const wallet = walletPick ?? (firstSavings ? String(firstSavings) : NEW_WALLET);
  const locked = Boolean(goal?.entries.length);

  const body = { name, icon, target, start, deadline: deadline || null, note, walletId: wallet === NEW_WALLET ? null : Number(wallet) };
  const save = useAction(() => (goal ? api.patch(`/goals/${goal.id}`, body) : api.post("/goals", body)), {
    done: goal ? "Đã lưu mục tiêu" : "Đã tạo mục tiêu",
    onDone: onClose,
  });
  // Đang sửa thì số đang có = số đã có sẵn mới + các lần góp, rút đã ghi.
  const saved = (goal ? goal.saved - goal.start : 0) + start;
  const plan = target > saved ? goalPlan({ target, start, saved, createdOn: goal?.createdOn ?? today, deadline: deadline || null, today }) : null;

  return (
    <ActionSheet title={goal ? "Sửa mục tiêu" : "Mục tiêu mới"} onClose={onClose} wide
      footer={<Button type="submit" form="goal-form" className="w-full" disabled={save.pending || !name.trim() || !target}>{goal ? "Lưu thay đổi" : "Tạo mục tiêu"}</Button>}>
      <form id="goal-form" noValidate data-plain className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
        <Input label="Muốn mua gì" placeholder="iPhone 17, xe máy, du lịch Đà Lạt…" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} error={save.errorOf("name")} />
        <fieldset>
          <legend className="mb-1.5 text-[14.5px] font-medium text-mut">Hình</legend>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-9">
            {GOAL_ICONS.map((key) => (
              <button key={key} type="button" aria-label={`Hình ${key}`} aria-pressed={key === icon} onClick={() => setIcon(key)}
                className={cn("grid aspect-square place-items-center rounded-2xl transition-[background-color,box-shadow]", key === icon ? "bg-tint inset-ring-2 inset-ring-primary" : "hover:bg-soft")}>
                <Sticker name={key} size={34} />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyInput label="Số tiền cần" value={target} onValue={setTarget} error={save.errorOf("target")} />
          <MoneyInput label="Đã để dành sẵn" value={start} onValue={setStart} error={save.errorOf("start")}
            hint={wallet === NEW_WALLET ? "Thành số dư đầu của ví Tiết kiệm mới." : "Số tiền này đã nằm sẵn trong ví giữ tiền."} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Input label="Hạn (không bắt buộc)" type="date" value={deadline} min={today} onChange={(e) => setDeadline(e.target.value)} error={save.errorOf("deadline")} />
            {deadline && <TextButton className="mt-1" onClick={() => setDeadline("")}>Bỏ hạn</TextButton>}
          </div>
          <Select label="Ví giữ tiền" value={wallet} disabled={locked} onChange={(e) => setWallet(e.target.value)} error={save.errorOf("walletId")}
            hint={locked ? "Đã có lần góp nên không đổi ví được." : "Mỗi lần góp là chuyển tiền thật sang ví này."}>
            {choices.map((w) => <option key={w.id} value={w.id}>{w.name} · {formatMoney(w.balance)}</option>)}
            {!goal && <option value={NEW_WALLET}>+ Tạo ví Tiết kiệm mới</option>}
          </Select>
        </div>
        <Input label="Ghi chú (không bắt buộc)" value={note} maxLength={255} onChange={(e) => setNote(e.target.value)} error={save.errorOf("note")} />
        {plan && (
          <p className="rounded-2xl bg-top px-4 py-3 text-[15px] text-strong">
            {plan.perMonth
              ? <>Mỗi tháng cần góp <b className="tabular">{formatMoney(plan.perMonth)}</b> trong {plan.monthsLeft} tháng để kịp hạn.</>
              : <>Còn <b className="tabular">{formatMoney(plan.left)}</b>. Không đặt hạn thì góp lúc nào cũng được.</>}
          </p>
        )}
      </form>
    </ActionSheet>
  );
}
