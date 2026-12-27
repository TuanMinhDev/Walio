import { z } from "zod";
import { isRealDate } from "@/lib/dates";
import { GOAL_ICONS, isGoalIcon } from "@/lib/goals";
import { formatMoney, MAX_AMOUNT } from "@/lib/money";
import type { DebtDirection, RefKey, SmartDraft, VoiceAction, VoiceTurn, WalletType } from "@/lib/types";
import { isUsableDate, type DraftContext } from "./normalize";

/* Các việc ngoài khoản thu chi khi nói: tạo ví, chuyển tiền, mục tiêu tiết kiệm, góp rút, khoản nợ, sửa khoản đã ghi. */

export type ActionContext = DraftContext & {
  walletTypes: Map<number, WalletType>;
  /** Mục tiêu chưa mua. */
  goals: { id: number; name: string; saved: number; target: number }[];
  /** Khoản nợ chưa trả xong, mới trước. */
  debts: { id: number; person: string; direction: DebtDirection; remaining: number }[];
  /** Khoản thu chi gần đây để sửa bằng giọng nói, mới trước. */
  recent: (SmartDraft & { id: number })[];
};

const WALLET_TYPES = ["cash", "bank", "ewallet", "savings", "other"] as const;
const TYPE_NAMES: Record<WalletType, string> = { cash: "tiền mặt", bank: "ngân hàng", ewallet: "ví điện tử", savings: "tiết kiệm", other: "khác" };

/** Ví kèm loại, cho câu nói (thẻ là ví ngân hàng, Momo là ví điện tử...). */
export const walletLines = (ctx: ActionContext) =>
  ctx.wallets.map((w) => `- ${w.id}: ${w.name} (${TYPE_NAMES[ctx.walletTypes.get(w.id) ?? "other"]})`).join("\n") || "(chưa có ví)";

export function actionLines(ctx: ActionContext) {
  const wallet = (id: number | null) => ctx.wallets.find((w) => w.id === id)?.name ?? "?";
  return `Mục tiêu tiết kiệm đang góp (tên: đã có / cần):
${ctx.goals.map((g) => `- ${g.name}: ${formatMoney(g.saved)} / ${formatMoney(g.target)}`).join("\n") || "(chưa có)"}
Khoản nợ chưa trả xong (người, chiều, còn lại):
${ctx.debts.map((d) => `- ${d.person}, ${d.direction === "lent" ? "người đó nợ người dùng" : "người dùng nợ người đó"}, còn ${formatMoney(d.remaining)}`).join("\n") || "(chưa có)"}
Giao dịch gần đây (id: ngày, loại, số tiền, ghi chú, danh mục id, ví):
${ctx.recent.map((t) => `- ${t.id}: ${t.date}, ${t.type === "income" ? "thu" : "chi"}, ${t.amount}, ${t.note || "không ghi chú"}, ${t.categoryId}, ${wallet(t.walletId)}`).join("\n") || "(chưa có)"}`;
}

export function actionRules() {
  return `Ngoài khoản thu chi, câu có thể yêu cầu các việc dưới đây. Mỗi việc chỉ ghi vào đúng một mảng, không ghi thêm thành khoản thu chi:
- wallets: tạo ví mới ("tạo ví ZaloPay 300 nghìn"). type: bank là ngân hàng, ewallet là Momo, ZaloPay, ShopeePay, cash là tiền mặt, savings là tiết kiệm, còn lại other. openingBalance: số tiền đang có trong ví, không nói thì 0. Không tạo ví trùng tên ví đã có.
- transfers: chuyển tiền giữa hai ví, nạp tiền vào ví, rút tiền ngân hàng ra tiền mặt ("chuyển 500k từ Vietcombank sang MoMo", "nạp 1 triệu vào MoMo"). from, to: tên ví đúng như danh sách Ví, hoặc tên ví mới tạo trong cùng câu. Không nói lấy tiền từ đâu thì from null, ứng dụng sẽ hỏi. Tiền mới (lương, được cho) là khoản thu, ghi vào transactions.
- goals: tạo mục tiêu tiết kiệm ("tiết kiệm mua xe máy 30 triệu đến tháng 6"). name: tên món ngắn gọn, viết hoa chữ đầu. target: số tiền cần. deadline: YYYY-MM-DD, "đến tháng 6" là ngày cuối của tháng 6 gần nhất từ hôm nay, "trong 6 tháng" là hôm nay cộng 6 tháng; không nói thì null. icon: một tên trong ${GOAL_ICONS.join(", ")}. wallet: ví giữ tiền nếu câu có nói, không thì null.
- goalEntries: góp tiền vào hoặc rút tiền ra từ mục tiêu ("góp 1 triệu vào quỹ laptop", "rút 500k từ quỹ xe"). kind deposit là góp, withdraw là rút. goal: tên mục tiêu đúng như danh sách Mục tiêu, hoặc tên mục tiêu mới tạo trong cùng câu. wallet: ví lấy tiền khi góp, ví nhận tiền khi rút; không nói thì null.
- debts: khoản nợ mới. direction lent khi người dùng cho người khác vay, mượn; borrowed khi người dùng vay, mượn của người khác. person: tên người như người dùng gọi ("chị Lan"). wallet: ví đưa tiền khi cho vay, ví nhận tiền khi đi vay; không nói thì null. dueDate: ngày hẹn trả nếu có, không thì null. note: ghi chú ngắn nếu có.
- debtPayments: trả hoặc thu một khoản nợ trong danh sách Khoản nợ ("Nam trả 100k", "trả chị Lan 500k"). person: tên người như trong danh sách. direction: chiều của khoản nợ đó (lent khi người kia trả lại cho người dùng, borrowed khi người dùng trả cho người kia). wallet: ví nhận hoặc ví trả, không nói thì null.
- edits: sửa khoản thu chi đã ghi trong danh sách Giao dịch gần đây ("sửa ăn trưa hôm qua thành 50 nghìn", "cà phê lúc nãy trả bằng MoMo"). transactionId: đúng id trong danh sách. Chỉ điền trường cần đổi, trường không đổi để null. walletId, categoryId là id trong danh sách.
- Không xóa gì bằng giọng nói.
askQuestion: chỉ hỏi khi không đoán chắc được: muốn sửa mà không biết khoản nào (không có hoặc có nhiều khoản khớp), không rõ sửa thành gì, hoặc không hiểu câu muốn làm gì. Hỏi một câu ngắn, thân thiện. askOptions: 2 tới 4 câu trả lời ngắn để người dùng bấm, ví dụ từng khoản có thể khớp ("Ăn trưa 45.000đ hôm qua"). Khi hỏi thì mọi mảng để rỗng. Không hỏi về ví hay nguồn tiền vì ứng dụng tự hỏi. Không hỏi thì askQuestion là chuỗi rỗng, askOptions rỗng.`;
}

/** Cuộc trò chuyện trước (AI đã hỏi lại), ghép vào trước câu trả lời mới. */
export function historyText(history: VoiceTurn[]) {
  if (!history.length) return "";
  return `Trước đó người dùng và bạn đã trao đổi (gộp cả câu đầu và các câu trả lời để hiểu yêu cầu):
${history.map((t) => `${t.role === "user" ? "Người dùng" : "Bạn hỏi"}: ${t.text}`).join("\n")}
`;
}

const nullable = (type: string) => ({ type, nullable: true });
const DATE = { type: "STRING", description: "YYYY-MM-DD" };
const obj = (properties: Record<string, object>) => ({ type: "OBJECT", properties, required: Object.keys(properties) });
export const ACTION_SCHEMA_PROPS = {
  wallets: { type: "ARRAY", items: obj({ name: { type: "STRING" }, type: { type: "STRING", enum: WALLET_TYPES }, openingBalance: { type: "INTEGER" } }) },
  transfers: { type: "ARRAY", items: obj({ amount: { type: "INTEGER" }, from: nullable("STRING"), to: nullable("STRING"), date: DATE, note: { type: "STRING" } }) },
  goals: { type: "ARRAY", items: obj({ name: { type: "STRING" }, icon: { type: "STRING", description: "Một tên hình mục tiêu trong lời dặn" }, target: { type: "INTEGER" }, deadline: { ...nullable("STRING"), description: "YYYY-MM-DD" }, wallet: nullable("STRING") }) },
  goalEntries: { type: "ARRAY", items: obj({ kind: { type: "STRING", enum: ["deposit", "withdraw"] }, goal: { type: "STRING" }, amount: { type: "INTEGER" }, wallet: nullable("STRING"), date: DATE }) },
  debts: { type: "ARRAY", items: obj({ direction: { type: "STRING", enum: ["lent", "borrowed"] }, person: { type: "STRING" }, amount: { type: "INTEGER" }, wallet: nullable("STRING"), date: DATE, dueDate: { ...nullable("STRING"), description: "YYYY-MM-DD" }, note: { type: "STRING" } }) },
  debtPayments: { type: "ARRAY", items: obj({ person: { type: "STRING" }, direction: { type: "STRING", enum: ["lent", "borrowed"] }, amount: { type: "INTEGER" }, wallet: nullable("STRING"), date: DATE }) },
  edits: {
    type: "ARRAY",
    items: obj({
      transactionId: { type: "INTEGER" }, type: { ...nullable("STRING"), enum: ["expense", "income"] }, amount: nullable("INTEGER"), note: nullable("STRING"),
      categoryId: nullable("INTEGER"), walletId: nullable("INTEGER"), date: { ...nullable("STRING"), description: "YYYY-MM-DD" },
    }),
  },
  askQuestion: { type: "STRING" },
  askOptions: { type: "ARRAY", items: { type: "STRING" } },
};

/* Kết quả AI: trường hỏng thì lấy giá trị an toàn, người dùng còn xem lại từng việc trước khi làm. */
const str = z.string().catch("");
const optStr = z.string().nullable().catch(null);
const num = z.number().catch(0);
const list = <T extends z.ZodType>(item: T) => z.array(item).max(20).catch([]);
export const actionsAiSchema = z.object({
  wallets: list(z.object({ name: str, type: z.enum(WALLET_TYPES).catch("other"), openingBalance: num })),
  transfers: list(z.object({ amount: num, from: optStr, to: optStr, date: optStr, note: str })),
  goals: list(z.object({ name: str, icon: str, target: num, deadline: optStr, wallet: optStr })),
  goalEntries: list(z.object({ kind: z.enum(["deposit", "withdraw"]).catch("deposit"), goal: str, amount: num, wallet: optStr, date: optStr })),
  debts: list(z.object({ direction: z.enum(["lent", "borrowed"]).catch("lent"), person: str, amount: num, wallet: optStr, date: optStr, dueDate: optStr, note: str })),
  debtPayments: list(z.object({ person: str, direction: z.enum(["lent", "borrowed"]).nullable().catch(null), amount: num, wallet: optStr, date: optStr })),
  edits: list(z.object({
    transactionId: z.number().int().catch(0), type: z.enum(["expense", "income"]).nullable().catch(null), amount: z.number().nullable().catch(null),
    note: optStr, categoryId: z.number().int().nullable().catch(null), walletId: z.number().int().nullable().catch(null), date: optStr,
  })),
  askQuestion: str,
  askOptions: z.array(z.string()).max(6).catch([]),
});
type ActionsAi = z.infer<typeof actionsAiSchema>;

/** Gấp tên để so: bỏ dấu, chữ thường, bỏ chữ "ví", "quỹ", "mục tiêu" đứng riêng và dấu cách. */
export function fold(name: string) {
  return name
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase()
    .replace(/\b(vi|quy|muc tieu)\b/g, " ").replace(/[^a-z0-9]/g, "");
}

/** Tìm đúng một tên khớp: trùng hẳn trước, rồi chứa nhau (ít nhất 3 ký tự). Khớp nhiều quá thì coi như không thấy. */
export function findByName<T>(name: string | null, items: T[], nameOf: (item: T) => string): T | undefined {
  const key = fold(name ?? "");
  if (!key) return undefined;
  const exact = items.filter((i) => fold(nameOf(i)) === key);
  if (exact.length) return exact[0];
  if (key.length < 3) return undefined;
  const near = items.filter((i) => {
    const other = fold(nameOf(i));
    return other.length >= 3 && (other.includes(key) || key.includes(other));
  });
  return near.length === 1 ? near[0] : undefined;
}

const money = (n: number) => Math.min(MAX_AMOUNT, Math.max(0, Math.round(n)));
const laterDate = (date: string | null, from: string) => (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && isRealDate(date) && date >= from && date <= "2100-12-31" ? date : null);

/** Ghép việc AI đọc ra với sổ thật: tên ví, mục tiêu, khoản nợ thành mã; ngày, số tiền hợp lệ; sửa khoản thì so với khoản cũ. */
export function normalizeActions(raw: ActionsAi, ctx: ActionContext): VoiceAction[] {
  const day = (date: string | null) => (isUsableDate(date, ctx.today) ? date : ctx.today);
  const newWallets = raw.wallets
    .map((w) => ({ name: w.name.trim().slice(0, 60), type: w.type, openingBalance: money(w.openingBalance) }))
    // Trùng tên ví đang có thì không tạo thêm: câu nói về ví đó là ví cũ.
    .filter((w) => w.name && !ctx.wallets.some((x) => fold(x.name) === fold(w.name)));
  const walletRef = (name: string | null): RefKey | null => {
    const exact = ctx.wallets.find((w) => fold(w.name) === fold(name ?? ""));
    if (exact) return `w:${exact.id}`;
    const fresh = newWallets.findIndex((w) => fold(w.name) === fold(name ?? ""));
    if (fresh >= 0) return `n:${fresh}`;
    const near = findByName(name, ctx.wallets, (w) => w.name);
    if (near) return `w:${near.id}`;
    const nearNew = findByName(name, newWallets, (w) => w.name);
    return nearNew ? `n:${newWallets.indexOf(nearNew)}` : null;
  };
  const goals = raw.goals.filter((g) => g.name.trim()).map((g) => ({
    kind: "goal" as const,
    name: g.name.trim().slice(0, 60),
    icon: isGoalIcon(g.icon) ? g.icon : "piggy",
    target: money(g.target),
    deadline: laterDate(g.deadline, ctx.today),
    wallet: g.wallet ? walletRef(g.wallet) : null,
  }));
  const goalRef = (name: string): RefKey | null => {
    const old = findByName(name, ctx.goals, (g) => g.name);
    if (old) return `g:${old.id}`;
    const fresh = findByName(name, goals, (g) => g.name);
    return fresh ? `n:${goals.indexOf(fresh)}` : null;
  };

  const actions: VoiceAction[] = [
    ...newWallets.map((w) => ({ kind: "wallet" as const, ...w })),
    ...raw.transfers.map((t) => ({ kind: "transfer" as const, amount: money(t.amount), date: day(t.date), note: t.note.trim().slice(0, 255), from: walletRef(t.from), to: walletRef(t.to) })),
    ...goals,
    ...raw.goalEntries.map((e) => ({ kind: "goalEntry" as const, entry: e.kind, goal: goalRef(e.goal), amount: money(e.amount), date: day(e.date), wallet: walletRef(e.wallet) })),
    ...raw.debts.filter((d) => d.person.trim()).map((d) => {
      const date = day(d.date);
      return { kind: "debt" as const, direction: d.direction, person: d.person.trim().slice(0, 80), amount: money(d.amount), date, dueDate: laterDate(d.dueDate, date), wallet: walletRef(d.wallet), note: d.note.trim().slice(0, 255) };
    }),
    ...raw.debtPayments.map((p) => {
      // Khoản cũ nhất còn mở của người đó, đúng chiều nếu AI nói được chiều.
      const open = ctx.debts.filter((d) => !p.direction || d.direction === p.direction);
      const person = findByName(p.person, open, (d) => d.person)?.person;
      const debt = open.filter((d) => d.person === person).at(-1);
      return { kind: "payment" as const, debtId: debt?.id ?? null, person: debt?.person ?? p.person.trim().slice(0, 80), amount: money(p.amount), date: day(p.date), wallet: walletRef(p.wallet) };
    }),
  ];

  for (const e of raw.edits) {
    const before = ctx.recent.find((t) => t.id === e.transactionId);
    if (!before) continue;
    const type = e.type ?? before.type;
    const ofType = ctx.categories.filter((c) => c.type === type);
    const keepCategory = ofType.some((c) => c.id === before.categoryId) ? before.categoryId : null;
    const mains = ofType.filter((c) => c.parentId === null);
    const fallback = mains.find((c) => c.name === (type === "income" ? "Thu khác" : "Khác"))?.id ?? mains[0]?.id ?? null;
    const after: SmartDraft = {
      type,
      amount: e.amount && e.amount > 0 ? money(e.amount) : before.amount,
      note: e.note?.trim() ? e.note.trim().slice(0, 255) : before.note,
      categoryId: ofType.find((c) => c.id === e.categoryId)?.id ?? keepCategory ?? fallback,
      walletId: ctx.wallets.find((w) => w.id === e.walletId)?.id ?? before.walletId,
      date: isUsableDate(e.date, ctx.today) ? e.date : before.date,
      icon: before.icon,
    };
    const { id, ...old } = before;
    if (JSON.stringify(after) !== JSON.stringify(old)) actions.push({ kind: "edit", transactionId: id, before: old, after });
  }
  return actions;
}

/** Câu hỏi lại của AI, rỗng là không hỏi. */
export function askOf(raw: ActionsAi) {
  const question = raw.askQuestion.trim();
  return question ? { question: question.slice(0, 300), options: raw.askOptions.map((o) => o.trim().slice(0, 80)).filter(Boolean).slice(0, 4) } : null;
}
