import { fromDbDate, todayIn } from "@/lib/dates";
import { goalPlan } from "@/lib/goals";
import { formatMoney } from "@/lib/money";
import type { CurrentUser, GoalDto, GoalEntryDto, GoalList, GoalShortfall } from "@/lib/types";
import { badRequest, conflict, notFound } from "@/server/http/errors";
import { assertTransactionValid } from "../transactions/service";
import type { TransactionInput } from "../transactions/schema";
import { walletRepo } from "../wallets/repo";
import { listWallets } from "../wallets/service";
import { goalRepo, type GoalRow } from "./repo";
import type { GoalEntryInput, GoalInput, GoalUpdate } from "./schema";
import { entryKind } from "./tally";

type Owner = Pick<CurrentUser, "id" | "timezone">;

/** Tên ví Tiết kiệm tạo kèm mục tiêu. Trùng tên ví đang có thì thêm số: Tiết kiệm 2, Tiết kiệm 3. */
const SAVINGS_NAME = "Tiết kiệm";

function toDto(row: GoalRow, owner: Owner, today: string): GoalDto {
  const entries: GoalEntryDto[] = row.transactions.flatMap((t) => {
    const kind = entryKind(row.walletId, t);
    if (!kind) return [];
    const wallet = kind === "withdraw" ? t.toWallet! : t.wallet;
    return [{ id: t.id, kind, amount: Number(t.amount), date: fromDbDate(t.transactionDate), note: t.note, wallet }];
  });
  const sum = (kind: GoalEntryDto["kind"]) => entries.filter((e) => e.kind === kind).reduce((total, e) => total + e.amount, 0);
  const start = Number(row.startAmount);
  const target = Number(row.targetAmount);
  const saved = start + sum("deposit") - sum("withdraw");
  const createdOn = todayIn(owner.timezone, row.createdAt);
  const deadline = row.deadline && fromDbDate(row.deadline);
  // Các lần được xếp mới trước, nên lần mua đầu tiên tìm thấy là lần gần nhất.
  const bought = entries.find((e) => e.kind === "purchase");
  return {
    id: row.id, name: row.name, icon: row.icon, note: row.note, target, start, saved, deadline, createdOn, wallet: row.wallet,
    ...goalPlan({ target, start, saved, createdOn, deadline, today }),
    purchase: bought ? { id: bought.id, date: bought.date, amount: bought.amount } : null,
    entries,
  };
}

/** Đang góp đứng trước, hạn sớm lên đầu, không hạn đứng sau. Đã mua nằm cuối, mua gần nhất trước. */
function byUrgency(a: GoalDto, b: GoalDto) {
  if (!a.purchase !== !b.purchase) return a.purchase ? 1 : -1;
  if (a.purchase && b.purchase) return b.purchase.date.localeCompare(a.purchase.date) || b.id - a.id;
  return (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999") || b.id - a.id;
}

/** Ví giữ tiền có số dư ít hơn tổng số các mục tiêu đang giữ trong nó: đã tiêu tiền để dành vào việc khác. */
async function shortfallsOf(userId: number, goals: GoalDto[]): Promise<GoalShortfall[]> {
  const held = new Map<number, number>();
  for (const goal of goals) if (!goal.purchase && goal.wallet && goal.saved > 0) held.set(goal.wallet.id, (held.get(goal.wallet.id) ?? 0) + goal.saved);
  if (!held.size) return [];
  const wallets = await listWallets(userId);
  return wallets
    .filter((w) => held.has(w.id) && w.balance < held.get(w.id)!)
    .map((w) => ({ wallet: { id: w.id, name: w.name }, balance: w.balance, held: held.get(w.id)! }));
}

export async function listGoals(owner: Owner): Promise<GoalList> {
  const today = todayIn(owner.timezone);
  const items = (await goalRepo.list(owner.id)).map((row) => toDto(row, owner, today)).sort(byUrgency);
  const saving = items.filter((g) => !g.purchase).reduce((total, g) => total + g.saved, 0);
  return { saving, items, shortfalls: await shortfallsOf(owner.id, items) };
}

export async function getGoal(owner: Owner, id: number) {
  const row = await goalRepo.find(owner.id, id);
  if (!row) throw notFound("mục tiêu");
  return toDto(row, owner, todayIn(owner.timezone));
}

/** keep: ví đang giữ tiền sẵn, được giữ dù ví đã cất. */
async function assertWallet(userId: number, id: number, keep?: number | null) {
  const wallet = await walletRepo.find(userId, id);
  if (!wallet) throw badRequest("Ví không tồn tại", "walletId");
  if (wallet.isArchived && id !== keep) throw badRequest("Ví này đã cất, bạn chọn ví khác", "walletId");
}

function assertDeadline(owner: Owner, deadline: string | null) {
  if (deadline && deadline < todayIn(owner.timezone)) throw badRequest("Hạn phải từ hôm nay trở đi", "deadline");
}

async function freeSavingsName(userId: number) {
  const taken = new Set((await walletRepo.list(userId)).map((w) => w.name.trim().toLowerCase()));
  for (let n = 1; ; n++) {
    const name = n === 1 ? SAVINGS_NAME : `${SAVINGS_NAME} ${n}`;
    if (!taken.has(name.toLowerCase())) return name;
  }
}

export async function createGoal(owner: Owner, { walletId, ...input }: GoalInput) {
  assertDeadline(owner, input.deadline);
  if (walletId !== null) {
    await assertWallet(owner.id, walletId);
    return goalRepo.create(owner.id, input, walletId);
  }
  return goalRepo.create(owner.id, input, null, await freeSavingsName(owner.id));
}

export async function updateGoal(owner: Owner, id: number, input: GoalUpdate) {
  const current = await getGoal(owner, id);
  if (input.deadline !== current.deadline) assertDeadline(owner, input.deadline);
  if (input.walletId !== current.wallet?.id) {
    // Các lần góp đã chuyển tiền vào ví cũ. Đổi ví thì những lần đó không còn tính được nữa.
    if (current.entries.length) throw conflict("Mục tiêu đã có lần góp nên không đổi được ví giữ tiền.");
    await assertWallet(owner.id, input.walletId);
  }
  await goalRepo.update(owner.id, id, input);
}

export async function removeGoal(userId: number, id: number) {
  const { count } = await goalRepo.remove(userId, id);
  if (!count) throw notFound("mục tiêu");
}

/** Lần góp, rút, mua thành một giao dịch thật. Ghi chú để trống thì tự đặt, để trang Giao dịch đọc ra ngay đó là gì. */
function toTransaction(goal: GoalDto, holder: number, input: GoalEntryInput): TransactionInput {
  const base = { amount: input.amount, date: input.date };
  if (input.kind === "deposit") return { ...base, type: "transfer", walletId: input.walletId, toWalletId: holder, note: input.note || `Góp cho ${goal.name}` };
  if (input.kind === "withdraw") return { ...base, type: "transfer", walletId: holder, toWalletId: input.walletId, note: input.note || `Rút từ ${goal.name}` };
  return { ...base, type: "expense", walletId: input.walletId, categoryId: input.categoryId, note: input.note || `Mua ${goal.name}` };
}

export async function addGoalEntry(owner: Owner, goalId: number, input: GoalEntryInput) {
  const goal = await getGoal(owner, goalId);
  if (goal.purchase) throw conflict("Mục tiêu này đã mua rồi.");
  if (!goal.wallet) throw badRequest("Mục tiêu chưa có ví giữ tiền. Bạn sửa mục tiêu để chọn ví.");
  const holder = goal.wallet.id;
  if (input.kind !== "purchase" && input.walletId === holder) throw badRequest("Chọn ví khác ví đang giữ tiền của mục tiêu", "walletId");
  if (input.kind === "withdraw" && input.amount > goal.saved) throw badRequest(`Mục tiêu chỉ đang có ${formatMoney(goal.saved)}`, "amount");

  const transaction = toTransaction(goal, holder, input);
  await assertTransactionValid(owner, transaction, [holder]);
  const result = await goalRepo.addEntry(owner.id, goalId, input.kind, transaction);
  if (!result) throw notFound("mục tiêu");
  if (result === "purchased") throw conflict("Mục tiêu này đã mua rồi.");
  if (result === "over") throw badRequest(`Mục tiêu chỉ đang có ${formatMoney(goal.saved)}`, "amount");
  return result;
}
