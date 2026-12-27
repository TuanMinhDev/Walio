import { api } from "@/lib/api";
import { formatDate, formatDayMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { CategoryDto, DebtDto, GoalDto, RefKey, SmartDraft, VoiceAction, WalletDto } from "@/lib/types";
import { draftProblem, fallbackCategory } from "./drafts";

/** Việc đang sửa trên màn, key để React giữ đúng thẻ khi bỏ một việc. */
export type EditAction = VoiceAction & { key: string };
let seq = 0;
export const actionKeys = (actions: VoiceAction[]): EditAction[] => actions.map((a) => ({ ...a, key: `a${++seq}` }));

/** Những gì cần biết để hiểu mã ví, mục tiêu, khoản nợ trong các việc. */
export type Book = { wallets: WalletDto[]; goals: GoalDto[]; debts: DebtDto[]; categories: CategoryDto[]; actions: VoiceAction[] };

export const idOf = (ref: RefKey | null | undefined) => (ref?.startsWith("w:") || ref?.startsWith("g:") ? Number(ref.slice(2)) : null);
export const newIndex = (ref: RefKey | null | undefined) => (ref?.startsWith("n:") ? Number(ref.slice(2)) : null);
const newWallets = (actions: VoiceAction[]) => actions.filter((a) => a.kind === "wallet");
const newGoals = (actions: VoiceAction[]) => actions.filter((a) => a.kind === "goal");

export function walletName(ref: RefKey | "income" | "new" | null, book: Book) {
  if (ref === "income") return "Tiền mới vào";
  if (ref === "new") return "ví Tiết kiệm mới";
  const id = idOf(ref);
  if (id !== null) return book.wallets.find((w) => w.id === id)?.name ?? "ví";
  const fresh = newWallets(book.actions)[newIndex(ref) ?? -1];
  return fresh ? fresh.name : "chưa chọn ví";
}
export function goalOf(ref: RefKey | null, book: Book) {
  const id = idOf(ref);
  if (id !== null) {
    const goal = book.goals.find((g) => g.id === id);
    return goal ? { name: goal.name, saved: goal.saved, holder: goal.wallet ? `w:${goal.wallet.id}` : null } : null;
  }
  const fresh = newGoals(book.actions)[newIndex(ref) ?? -1];
  return fresh ? { name: fresh.name, saved: 0, holder: fresh.wallet } : null;
}

/** Mục tiêu chưa nói ví giữ tiền: lấy ví Tiết kiệm đầu tiên, chưa có thì tạo ví Tiết kiệm mới. */
export function prepare(actions: VoiceAction[], wallets: WalletDto[]): VoiceAction[] {
  const savings = wallets.find((w) => w.type === "savings" && !w.isArchived);
  return actions.map((a) => (a.kind === "goal" && a.wallet === null ? { ...a, wallet: savings ? `w:${savings.id}` : "new" } : a));
}

/** Chỗ còn thiếu của một việc, null là làm được. */
export function actionProblem(a: VoiceAction, book: Book): string | null {
  switch (a.kind) {
    case "wallet": {
      if (!a.name.trim()) return "Nhập tên ví";
      const key = a.name.trim().toLocaleLowerCase("vi");
      if (book.wallets.some((w) => w.name.trim().toLocaleLowerCase("vi") === key)) return `Đã có ví ${a.name.trim()}`;
      if (newWallets(book.actions).filter((w) => w.name.trim().toLocaleLowerCase("vi") === key).length > 1) return "Hai ví mới trùng tên";
      return null;
    }
    case "transfer":
      if (!a.amount) return "Nhập số tiền";
      if (!a.from) return "Chọn tiền lấy từ đâu";
      if (!a.to) return "Chọn ví nhận";
      if (a.from === a.to) return "Hai ví phải khác nhau";
      return null;
    case "goal":
      if (!a.name.trim()) return "Nhập tên món";
      if (!a.target) return "Nhập số tiền cần";
      if (!a.wallet) return "Chọn ví giữ tiền";
      return null;
    case "goalEntry": {
      const goal = goalOf(a.goal, book);
      if (!goal) return "Chọn mục tiêu";
      if (!a.amount) return "Nhập số tiền";
      if (!a.wallet) return a.entry === "deposit" ? "Chọn ví lấy tiền" : "Chọn ví nhận tiền";
      if (a.wallet === goal.holder) return "Chọn ví khác ví đang giữ tiền của mục tiêu";
      if (a.entry === "withdraw" && newIndex(a.goal) === null && a.amount > goal.saved) return `Mục tiêu chỉ đang có ${formatMoney(goal.saved)}`;
      return null;
    }
    case "debt":
      if (!a.person.trim()) return "Nhập tên người";
      if (!a.amount) return "Nhập số tiền";
      return null;
    case "payment": {
      const debt = book.debts.find((d) => d.id === a.debtId);
      if (!debt) return a.person ? `Chưa thấy khoản nợ nào của ${a.person}, bạn chọn khoản nợ` : "Chọn khoản nợ";
      if (!a.amount) return "Nhập số tiền";
      if (a.amount > debt.remaining) return `Khoản này chỉ còn ${formatMoney(debt.remaining)}`;
      if (a.date < debt.startDate) return "Ngày trả phải từ ngày vay trở đi";
      return null;
    }
    case "edit":
      return draftProblem(a.after);
  }
}

const outOf = (d: SmartDraft) => (d.type === "expense" ? d.amount : -d.amount);
/** Tiền ra khỏi các ví đang có (âm là tiền vào), để báo ví không đủ tiền. Ví mới chưa có số dư nên không tính. */
export function actionOutflows(a: VoiceAction, book: Book): { walletId: number | null; amount: number }[] {
  const w = (ref: RefKey | "income" | "new" | null) => (ref && ref !== "income" && ref !== "new" ? idOf(ref) : null);
  switch (a.kind) {
    case "transfer":
      return [{ walletId: w(a.from), amount: a.amount }, { walletId: w(a.to), amount: -a.amount }];
    case "goalEntry": {
      const holder = w(goalOf(a.goal, book)?.holder ?? null);
      return a.entry === "deposit" ? [{ walletId: w(a.wallet), amount: a.amount }, { walletId: holder, amount: -a.amount }] : [{ walletId: holder, amount: a.amount }, { walletId: w(a.wallet), amount: -a.amount }];
    }
    case "debt":
      return [{ walletId: w(a.wallet), amount: a.direction === "lent" ? a.amount : -a.amount }];
    case "payment": {
      const debt = book.debts.find((d) => d.id === a.debtId);
      return debt ? [{ walletId: w(a.wallet), amount: debt.direction === "borrowed" ? a.amount : -a.amount }] : [];
    }
    case "edit":
      return [{ walletId: a.before.walletId, amount: -outOf(a.before) }, { walletId: a.after.walletId, amount: outOf(a.after) }];
    default:
      return [];
  }
}

/** Một việc đã làm: dòng hiện ở màn Đã làm, cách hoàn tác, tiền ra vào các ví. */
export type DoneStep = {
  key: string;
  kind: VoiceAction["kind"] | "topup";
  title: string;
  sub: string;
  person?: string;
  outflows: { walletId: number; amount: number }[];
  undo: () => Promise<unknown>;
  before?: boolean;
};
const bodyOf = ({ type, amount, note, categoryId, walletId, date, icon }: SmartDraft) => ({ type, amount, note, categoryId, walletId, date, icon });

/**
 * Làm lần lượt: tạo ví mới, ghi các khoản thu chi và chuyển tiền (cùng một lần, lỗi thì không ghi khoản nào), tạo mục tiêu,
 * góp rút, khoản nợ, lần trả, rồi sửa khoản cũ. Một bước lỗi thì hoàn lại các bước đã làm, như chưa làm gì.
 */
export async function runVoice(drafts: SmartDraft[], actions: VoiceAction[], book: Book): Promise<{ ids: number[]; steps: DoneStep[] }> {
  const steps: DoneStep[] = [];
  let ids: number[] = [];
  const walletIds: number[] = [];
  const goalIds: number[] = [];
  const wid = (ref: RefKey | null) => idOf(ref) ?? walletIds[newIndex(ref) ?? -1] ?? null;
  const name = (ref: RefKey | "income" | "new" | null) => walletName(ref, book);
  try {
    for (const a of actions) {
      if (a.kind !== "wallet") continue;
      const { id } = await api.post<{ id: number }>("/wallets", { name: a.name.trim(), type: a.type, openingBalance: a.openingBalance });
      walletIds.push(id);
      steps.push({ key: `w${id}`, kind: "wallet", title: `Đã tạo ví ${a.name.trim()}`, sub: `Số dư ban đầu ${formatMoney(a.openingBalance)}`, outflows: [{ walletId: id, amount: -a.openingBalance }],
        undo: () => api.delete(`/wallets/${id}`), before: true });
    }

    // Khoản thu chi, chuyển tiền và tiền mới vào ghi chung một lần để lỗi thì không ghi khoản nào.
    const moves = actions.filter((a) => a.kind === "transfer");
    const income = fallbackCategory(book.categories, "income");
    const rows = [
      ...drafts.map(bodyOf),
      ...moves.map((t) => (t.from === "income"
        ? { type: "income" as const, amount: t.amount, note: t.note || `Nạp tiền vào ${name(t.to)}`, categoryId: income, walletId: wid(t.to), date: t.date, icon: null }
        : { type: "transfer" as const, amount: t.amount, note: t.note, walletId: wid(t.from), toWalletId: wid(t.to), date: t.date })),
    ];
    if (rows.length) {
      const form = new FormData();
      form.set("data", JSON.stringify({ source: "voice", keepImage: false, transactions: rows }));
      const saved = await api.upload<{ ids: number[] }>("/smart/save", form);
      ids = saved.ids.slice(0, drafts.length);
      moves.forEach((t, i) => {
        const id = saved.ids[drafts.length + i];
        const to = wid(t.to)!;
        const undo = () => api.delete(`/transactions/${id}`);
        if (t.from === "income") steps.push({ key: `t${id}`, kind: "topup", title: `Đã nạp ${formatMoney(t.amount)} vào ${name(t.to)}`, sub: "Tiền mới vào, ghi là khoản thu", outflows: [{ walletId: to, amount: -t.amount }], undo });
        else steps.push({ key: `t${id}`, kind: "transfer", title: `Đã chuyển ${formatMoney(t.amount)}`, sub: `${name(t.from)} → ${name(t.to)}`, outflows: [{ walletId: wid(t.from)!, amount: t.amount }, { walletId: to, amount: -t.amount }], undo });
      });
      // Bước ghi chung coi như một bước: lỗi sau đó thì xóa các khoản thu chi vừa ghi.
      if (ids.length) steps.push({ key: "drafts", kind: "edit", title: "", sub: "", outflows: [], undo: () => Promise.all(ids.map((id) => api.delete(`/transactions/${id}`))) });
    }

    for (const g of actions) {
      if (g.kind !== "goal") continue;
      const fresh = g.wallet === "new";
      const { id } = await api.post<{ id: number }>("/goals", { name: g.name.trim(), icon: g.icon, target: g.target, start: 0, deadline: g.deadline, note: "", walletId: fresh ? null : wid(g.wallet) });
      goalIds.push(id);
      const holder = fresh ? (await api.get<GoalDto>(`/goals/${id}`)).wallet?.id ?? null : null;
      steps.push({
        key: `g${id}`, kind: "goal", title: `Đã tạo mục tiêu ${g.name.trim()}`,
        sub: `${formatMoney(g.target)}${g.deadline ? `, hạn ${formatDate(g.deadline)}` : ""}${fresh ? ", giữ tiền ở ví Tiết kiệm mới" : ""}`, outflows: [],
        undo: async () => {
          await api.delete(`/goals/${id}`);
          if (holder) await api.delete(`/wallets/${holder}`);
        },
      });
    }

    for (const e of actions) {
      if (e.kind !== "goalEntry") continue;
      const goal = goalOf(e.goal, book)!;
      const goalId = idOf(e.goal) ?? goalIds[newIndex(e.goal) ?? -1];
      const { id } = await api.post<{ id: number }>(`/goals/${goalId}/entries`, { kind: e.entry, amount: e.amount, date: e.date, note: "", walletId: wid(e.wallet) });
      const holder = wid(goal.holder);
      const flow = [{ walletId: wid(e.wallet)!, amount: e.entry === "deposit" ? e.amount : -e.amount }, ...(holder ? [{ walletId: holder, amount: e.entry === "deposit" ? -e.amount : e.amount }] : [])];
      steps.push({ key: `t${id}`, kind: "goalEntry", title: `Đã ${e.entry === "deposit" ? "góp" : "rút"} ${formatMoney(e.amount)} ${e.entry === "deposit" ? "vào" : "từ"} ${goal.name}`,
        sub: `${e.entry === "deposit" ? "Lấy từ" : "Về ví"} ${name(e.wallet)}`, outflows: flow, undo: () => api.delete(`/transactions/${id}`) });
    }

    for (const d of actions) {
      if (d.kind !== "debt") continue;
      const walletId = wid(d.wallet);
      const { id } = await api.post<{ id: number }>("/debts", { direction: d.direction, person: d.person.trim(), amount: d.amount, startDate: d.date, dueDate: d.dueDate, walletId, note: d.note });
      steps.push({ key: `d${id}`, kind: "debt", person: d.person.trim(), title: d.direction === "lent" ? `${d.person.trim()} nợ bạn` : `Bạn nợ ${d.person.trim()}`,
        sub: `${formatMoney(d.amount)} · ${formatDayMonth(d.date)}${d.dueDate ? ` · hẹn trả ${formatDate(d.dueDate)}` : ""}${walletId ? ` · ${name(d.wallet)}` : " · chỉ ghi sổ"}`,
        outflows: walletId ? [{ walletId, amount: d.direction === "lent" ? d.amount : -d.amount }] : [], undo: () => api.delete(`/debts/${id}`) });
    }

    for (const p of actions) {
      if (p.kind !== "payment") continue;
      const debt = book.debts.find((d) => d.id === p.debtId)!;
      const walletId = wid(p.wallet);
      const { id } = await api.post<{ id: number }>(`/debts/${debt.id}/payments`, { amount: p.amount, date: p.date, walletId, note: "" });
      const collect = debt.direction === "lent";
      steps.push({ key: `p${id}`, kind: "payment", title: collect ? `Đã thu ${formatMoney(p.amount)} của ${debt.person}` : `Đã trả ${debt.person} ${formatMoney(p.amount)}`,
        sub: `Còn ${formatMoney(debt.remaining - p.amount)}${walletId ? ` · ${name(p.wallet)}` : " · chỉ ghi sổ"}`,
        outflows: walletId ? [{ walletId, amount: collect ? -p.amount : p.amount }] : [], undo: () => api.delete(`/debts/${debt.id}/payments/${id}`) });
    }

    for (const e of actions) {
      if (e.kind !== "edit") continue;
      await api.put(`/transactions/${e.transactionId}`, bodyOf(e.after));
      const changed = [
        e.after.amount !== e.before.amount && `${formatMoney(e.before.amount)} → ${formatMoney(e.after.amount)}`,
        e.after.walletId !== e.before.walletId && `${name(`w:${e.before.walletId}`)} → ${name(`w:${e.after.walletId}`)}`,
        e.after.note !== e.before.note && `“${e.before.note}” → “${e.after.note}”`,
        e.after.date !== e.before.date && `${formatDayMonth(e.before.date)} → ${formatDayMonth(e.after.date)}`,
        (e.after.categoryId !== e.before.categoryId || e.after.type !== e.before.type) && "đổi danh mục",
      ].filter(Boolean).join(", ");
      steps.push({ key: `e${e.transactionId}`, kind: "edit", title: `Đã sửa ${e.before.note || "khoản cũ"}`, sub: changed,
        outflows: [{ walletId: e.before.walletId!, amount: -outOf(e.before) }, { walletId: e.after.walletId!, amount: outOf(e.after) }],
        undo: () => api.put(`/transactions/${e.transactionId}`, bodyOf(e.before)) });
    }
  } catch (error) {
    // Hoàn lại các bước đã làm, mới trước. Hoàn lại lỗi thì báo rõ để người dùng tự kiểm.
    const left: string[] = [];
    for (const step of [...steps].reverse()) await step.undo().catch(() => left.push(step.title || "các khoản thu chi"));
    const why = error instanceof Error ? error.message : "Có lỗi";
    throw new Error(left.length ? `${why}. Chưa hoàn lại được: ${left.join(", ")}, bạn kiểm lại giúp.` : `${why}. Chưa làm việc nào cả.`);
  }
  return { ids, steps: steps.filter((s) => s.key !== "drafts") };
}
