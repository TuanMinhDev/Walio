import { formatDayMonth } from "./dates";
import { formatMoney } from "./money";

/** Tên của chính người dùng trong danh sách người cùng trả. Không cho thêm người khác trùng tên này. */
export const ME = "Bạn";
export type SplitMode = "equal" | "items" | "custom";
export type SplitItem = { name: string; amount: number };
export type Share = { person: string; amount: number; items: string[] };
export type SplitPlan = {
  /** Phần của bạn: thành khoản chi. 0 khi bạn không có phần. */
  mine: number;
  myItems: string[];
  /** Phần của từng người khác: thành khoản họ nợ bạn. */
  others: Share[];
  problem: string | null;
};

type Input = {
  total: number;
  /** Người cùng trả, không gồm bạn, theo thứ tự đã chọn. */
  others: string[];
  /** Bạn có phần trong hóa đơn hay không. */
  me: boolean;
  mode: SplitMode;
  /** Các món đọc được có số tiền. */
  items: SplitItem[];
  /** Ai dùng món nào, theo vị trí món. Chưa bấm thì là tất cả mọi người. */
  who: (string[] | undefined)[];
  /** Số tiền tự nhập của từng người khác. */
  custom: Record<string, number>;
};

/** Chia đúng tới từng đồng: mỗi người một phần bằng nhau, phần lẻ cho người gánh (bạn nếu có trong nhóm). */
function exact(amount: number, group: string[], absorber: string) {
  const base = Math.floor(amount / group.length);
  return group.map((person) => ({ person, amount: person === absorber ? amount - base * (group.length - 1) : base }));
}

/**
 * Chia một hóa đơn. Chia đều: mỗi người khác làm tròn tới 1.000đ, phần lẻ tính vào bạn (bạn không có phần thì vào người đầu).
 * Theo món: món nhiều người dùng thì chia đều món đó; tổng hóa đơn khác tổng các món (phí, giảm giá, món đọc sót) thì phần chênh chia đều cho mọi người.
 * Tự nhập: gõ phần từng người khác, phần của bạn là phần còn lại.
 */
export function planSplit({ total, others, me, mode, items, who, custom }: Input): SplitPlan {
  const people = me ? [ME, ...others] : others;
  const fail = (problem: string): SplitPlan => ({ mine: 0, myItems: [], others: [], problem });
  if (total <= 0) return fail("Nhập tổng tiền hóa đơn");
  if (!others.length) return fail("Chọn ít nhất một người cùng trả");
  const absorber = me ? ME : others[0];
  const sums = new Map(people.map((p) => [p, { amount: 0, items: [] as string[] }]));
  const add = (person: string, amount: number, item?: string) => {
    const s = sums.get(person)!;
    s.amount += amount;
    if (item) s.items.push(item);
  };

  if (mode === "equal") {
    let base = Math.round(total / people.length / 1000) * 1000;
    if (base * (people.length - 1) > total) base = Math.floor(total / people.length);
    for (const p of people) add(p, p === absorber ? total - base * (people.length - 1) : base);
  } else if (mode === "items") {
    if (!items.length) return fail("Hóa đơn chưa đọc được món nào, bạn chọn Chia đều hoặc Tự nhập");
    let listed = 0;
    for (const [i, item] of items.entries()) {
      const group = (who[i] ?? people).filter((p) => sums.has(p));
      if (!group.length) return fail(`Chọn người dùng ${item.name}`);
      for (const s of exact(item.amount, group, group.includes(absorber) ? absorber : group[0])) add(s.person, s.amount, item.name);
      listed += item.amount;
    }
    if (total !== listed) for (const s of exact(total - listed, people, absorber)) add(s.person, s.amount);
  } else {
    for (const p of others) {
      if (!(custom[p] > 0)) return fail(`Nhập phần của ${p}`);
      add(p, custom[p]);
    }
    const rest = total - others.reduce((sum, p) => sum + custom[p], 0);
    if (rest < 0) return fail(`Phần của mọi người vượt tổng hóa đơn ${formatMoney(-rest)}`);
    if (me) add(ME, rest);
    else if (rest > 0) return fail(`Còn ${formatMoney(rest)} chưa chia cho ai`);
  }

  for (const p of people) {
    const { amount, items: used } = sums.get(p)!;
    if (amount < 0) return fail(`Phần của ${p === ME ? "bạn" : p} bị âm, bạn kiểm lại tổng tiền`);
    if (p !== ME && amount === 0) return fail(mode === "items" && !used.length ? `${p} chưa có món nào` : `Phần của ${p} đang là 0đ`);
  }
  const mine = me ? sums.get(ME)! : { amount: 0, items: [] };
  return { mine: mine.amount, myItems: mine.items, others: others.map((p) => ({ person: p, ...sums.get(p)! })), problem: null };
}

/** Ghi chú của khoản nợ: nơi mua, ngày trên hóa đơn và các món người đó dùng (hoặc chia mấy người). */
export function shareNote(place: string, date: string, share: Share, count: number, mode: SplitMode) {
  const head = `${place.trim() || "Hóa đơn"} ${formatDayMonth(date)}`;
  const tail = mode === "items" && share.items.length ? `: ${share.items.join(", ")}` : mode === "equal" ? `, chia ${count}` : "";
  return `${head}${tail}`.slice(0, 255);
}

/** Ghép tên người mới vào danh sách: bỏ khoảng trắng thừa, không trùng (không phân biệt hoa thường), không trùng "Bạn". */
export function addPerson(list: string[], raw: string): { list: string[]; error?: string } {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!name) return { list, error: "Nhập tên người" };
  if (name.length > 80) return { list, error: "Tên tối đa 80 ký tự" };
  const key = name.toLocaleLowerCase("vi");
  if (key === ME.toLocaleLowerCase("vi")) return { list, error: "Bạn đã có trong danh sách rồi" };
  if (list.some((p) => p.toLocaleLowerCase("vi") === key)) return { list, error: `${name} đã có trong danh sách` };
  if (list.length >= 20) return { list, error: "Chia tối đa cho 20 người" };
  return { list: [...list, name] };
}
