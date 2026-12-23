import { describe, expect, it } from "vitest";
import { goalPlan, monthsBetween } from "@/lib/goals";
import { goalSchema } from "@/server/modules/goals/schema";
import { addGoalEntry, createGoal, getGoal, listGoals, removeGoal, updateGoal } from "@/server/modules/goals/service";
import { listTransactions, removeTransaction, updateTransaction } from "@/server/modules/transactions/service";
import { listWallets, removeWallet } from "@/server/modules/wallets/service";
import { newLedger } from "./helpers";

const balances = async (userId: number) => Object.fromEntries((await listWallets(userId)).map((w) => [w.name, w.balance]));
const goal = (over: object = {}) => ({ name: "iPhone 17", icon: "phone" as const, target: 30_000_000, start: 0, deadline: null, walletId: null, note: "", ...over });
const DAY = "2026-12-20";

describe("kế hoạch góp", () => {
  const base = { target: 30_000_000, start: 3_000_000, createdOn: "2026-12-23", deadline: "2027-12-31" };

  it("đúng như bản vẽ: 12 tháng, mỗi tháng 2.250.000đ, góp đều là đúng tiến độ", () => {
    expect(goalPlan({ ...base, saved: 3_000_000, today: "2026-12-23" })).toMatchObject({ monthsLeft: 12, perMonth: 2_250_000, pace: "onTrack", percent: 10, left: 27_000_000 });
    expect(goalPlan({ ...base, saved: 7_500_000, today: "2027-02-05" })).toMatchObject({ monthsLeft: 10, perMonth: 2_250_000, pace: "onTrack", percent: 25 });
  });

  it("góp ít hơn kế hoạch là đang chậm, nói rõ chậm bao nhiêu", () => {
    // 23/12 tới 05/02 mới qua 1 tháng tròn: phải có 3tr + 27tr/12 = 5,25tr.
    expect(goalPlan({ ...base, saved: 4_000_000, today: "2027-02-05" })).toMatchObject({ pace: "behind", behindBy: 1_250_000 });
    expect(goalPlan({ ...base, saved: 5_250_000, today: "2027-02-05" }).pace).toBe("onTrack");
  });

  it("đủ tiền, quá hạn, không hạn, hạn trong tháng này", () => {
    expect(goalPlan({ ...base, saved: 30_000_000, today: "2027-02-05" })).toMatchObject({ pace: "reached", left: 0, percent: 100, perMonth: null });
    expect(goalPlan({ ...base, saved: 31_000_000, today: "2027-02-05" }).percent).toBe(100);
    expect(goalPlan({ ...base, saved: 9_000_000, today: "2028-01-01" })).toMatchObject({ pace: "overdue", perMonth: null });
    expect(goalPlan({ ...base, deadline: null, saved: 9_000_000, today: "2027-02-05" })).toMatchObject({ pace: "noDeadline", perMonth: null, monthsLeft: null });
    expect(goalPlan({ ...base, deadline: "2027-02-28", saved: 29_000_000, today: "2027-02-05" })).toMatchObject({ monthsLeft: 1, perMonth: 1_000_000 });
  });

  it("làm tròn lên tới nghìn đồng, đếm tháng theo lịch", () => {
    expect(goalPlan({ target: 1_000_001, start: 0, saved: 0, createdOn: "2026-12-01", deadline: "2027-03-01", today: "2026-12-01" }).perMonth).toBe(334_000);
    expect([monthsBetween("2026-12-31", "2027-01-01"), monthsBetween("2026-01-15", "2026-01-30"), monthsBetween("2026-12-23", "2027-12-01")]).toEqual([1, 0, 12]);
  });

  it("số đã có phải nhỏ hơn số cần, hình phải nằm trong bộ cho sẵn", () => {
    expect(goalSchema.safeParse(goal({ start: 30_000_000 })).error?.issues[0]).toMatchObject({ path: ["start"], message: "Số đã có phải nhỏ hơn số tiền cần" });
    expect(goalSchema.safeParse(goal({ icon: "robot" })).success).toBe(false);
    expect(goalSchema.safeParse(goal()).success).toBe(true);
  });
});

describe("mục tiêu tiết kiệm", () => {
  it("tạo mục tiêu thì tạo luôn ví Tiết kiệm, số đã có thành số dư đầu; trùng tên thì đánh số", async () => {
    const { user } = await newLedger();
    const first = await createGoal(user, goal({ start: 3_000_000 }));
    await createGoal(user, goal({ name: "Du lịch Đà Lạt", icon: "plane", target: 8_000_000 }));
    expect(await balances(user.id)).toEqual({ "Ngân hàng": 1_000_000, "Tiền mặt": 200_000, "Tiết kiệm": 3_000_000, "Tiết kiệm 2": 0 });
    expect((await listWallets(user.id)).find((w) => w.name === "Tiết kiệm")?.type).toBe("savings");
    expect(await getGoal(user, first.id)).toMatchObject({ saved: 3_000_000, percent: 10, wallet: { name: "Tiết kiệm" }, purchase: null });
  });

  it("góp là chuyển ví thật: ví nguồn giảm, ví giữ tiền tăng, tổng không đổi, hiện ở Giao dịch", async () => {
    const l = await newLedger();
    const { id } = await createGoal(l.user, goal());
    await addGoalEntry(l.user, id, { kind: "deposit", amount: 250_000, date: DAY, walletId: l.bank, note: "" });
    await addGoalEntry(l.user, id, { kind: "deposit", amount: 50_000, date: DAY, walletId: l.cash, note: "Tiền lẻ" });
    expect(await balances(l.user.id)).toEqual({ "Ngân hàng": 750_000, "Tiền mặt": 150_000, "Tiết kiệm": 300_000 });
    const g = await getGoal(l.user, id);
    expect(g.saved).toBe(300_000);
    expect(g.entries.map((e) => [e.kind, e.amount, e.wallet.name])).toEqual([["deposit", 50_000, "Tiền mặt"], ["deposit", 250_000, "Ngân hàng"]]);
    const page = await listTransactions(l.user.id, { limit: 40 });
    expect(page.items.map((t) => [t.note, t.type, t.goal?.kind])).toEqual([["Tiền lẻ", "transfer", "deposit"], ["Góp cho iPhone 17", "transfer", "deposit"]]);
    await expect(addGoalEntry(l.user, id, { kind: "deposit", amount: 1, date: DAY, walletId: g.wallet!.id, note: "" })).rejects.toThrow("khác ví đang giữ tiền");
    await expect(addGoalEntry(l.user, id, { kind: "deposit", amount: 1, date: "2999-01-01", walletId: l.bank, note: "" })).rejects.toThrow("sau hôm nay");
  });

  it("rút không quá số đang có; hai lần rút cùng lúc chỉ một lần qua", async () => {
    const l = await newLedger();
    const { id } = await createGoal(l.user, goal({ start: 100_000 }));
    await addGoalEntry(l.user, id, { kind: "deposit", amount: 100_000, date: DAY, walletId: l.bank, note: "" });
    await expect(addGoalEntry(l.user, id, { kind: "withdraw", amount: 200_001, date: DAY, walletId: l.cash, note: "" })).rejects.toThrow("chỉ đang có 200.000đ");
    const results = await Promise.allSettled([
      addGoalEntry(l.user, id, { kind: "withdraw", amount: 150_000, date: DAY, walletId: l.cash, note: "" }),
      addGoalEntry(l.user, id, { kind: "withdraw", amount: 150_000, date: DAY, walletId: l.cash, note: "" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await getGoal(l.user, id)).saved).toBe(50_000);
    expect(await balances(l.user.id)).toEqual({ "Ngân hàng": 900_000, "Tiền mặt": 350_000, "Tiết kiệm": 50_000 });
  });

  it("đã mua: ghi khoản chi, thôi tính vào số đang để dành, không góp nữa; xóa khoản chi thì mở lại", async () => {
    const l = await newLedger();
    const { id } = await createGoal(l.user, goal({ target: 500_000 }));
    await addGoalEntry(l.user, id, { kind: "deposit", amount: 500_000, date: DAY, walletId: l.bank, note: "" });
    expect((await getGoal(l.user, id)).pace).toBe("reached");
    const bought = await addGoalEntry(l.user, id, { kind: "purchase", amount: 480_000, date: DAY, walletId: (await getGoal(l.user, id)).wallet!.id, categoryId: l.shop, note: "" });
    const g = await getGoal(l.user, id);
    expect(g.purchase).toEqual({ id: bought.id, date: DAY, amount: 480_000 });
    expect((await listGoals(l.user)).saving).toBe(0);
    expect(await balances(l.user.id)).toEqual({ "Ngân hàng": 500_000, "Tiền mặt": 200_000, "Tiết kiệm": 20_000 });
    await expect(addGoalEntry(l.user, id, { kind: "deposit", amount: 1, date: DAY, walletId: l.bank, note: "" })).rejects.toThrow("đã mua rồi");
    await removeTransaction(l.user.id, bought.id);
    expect((await getGoal(l.user, id)).purchase).toBeNull();
    expect((await listGoals(l.user)).saving).toBe(500_000);
  });

  it("sửa lần góp ở Giao dịch: đổi số tiền thì vẫn tính, chuyển sang hai ví khác thì thôi gắn mục tiêu", async () => {
    const l = await newLedger();
    const { id } = await createGoal(l.user, goal());
    const { id: tx } = await addGoalEntry(l.user, id, { kind: "deposit", amount: 100_000, date: DAY, walletId: l.bank, note: "" });
    const holder = (await getGoal(l.user, id)).wallet!.id;
    await updateTransaction(l.user, tx, { type: "transfer", amount: 120_000, date: DAY, note: "Góp", walletId: l.bank, toWalletId: holder });
    expect((await getGoal(l.user, id)).saved).toBe(120_000);
    await updateTransaction(l.user, tx, { type: "transfer", amount: 120_000, date: DAY, note: "Góp", walletId: l.bank, toWalletId: l.cash });
    expect((await getGoal(l.user, id)).saved).toBe(0);
    expect((await listTransactions(l.user.id, { limit: 40 })).items[0].goal).toBeNull();
  });

  it("đổi ví giữ tiền chỉ khi chưa góp; hạn không được trước hôm nay; xóa mục tiêu giữ lại giao dịch", async () => {
    const l = await newLedger();
    const { id } = await createGoal(l.user, goal({ walletId: l.cash, start: 50_000 }));
    const edit = { ...goal(), start: 50_000, walletId: l.bank };
    await updateGoal(l.user, id, edit);
    expect((await getGoal(l.user, id)).wallet?.id).toBe(l.bank);
    await addGoalEntry(l.user, id, { kind: "deposit", amount: 10_000, date: DAY, walletId: l.cash, note: "" });
    await expect(updateGoal(l.user, id, { ...edit, walletId: l.cash })).rejects.toThrow("không đổi được ví");
    await expect(updateGoal(l.user, id, { ...edit, deadline: "2020-01-01" })).rejects.toThrow("từ hôm nay");
    await expect(createGoal(l.user, goal({ deadline: "2020-01-01" }))).rejects.toThrow("từ hôm nay");
    await updateGoal(l.user, id, { ...edit, name: "iPhone 17 Pro", target: 35_000_000, deadline: "2027-12-31" });
    expect(await getGoal(l.user, id)).toMatchObject({ name: "iPhone 17 Pro", target: 35_000_000, saved: 60_000, deadline: "2027-12-31" });
    await expect(removeWallet(l.user.id, l.bank)).rejects.toThrow();

    await removeGoal(l.user.id, id);
    await expect(getGoal(l.user, id)).rejects.toThrow();
    const page = await listTransactions(l.user.id, { limit: 40 });
    expect(page.items).toHaveLength(1);
    expect(page.items[0].goal).toBeNull();
    expect(await balances(l.user.id)).toEqual({ "Ngân hàng": 1_010_000, "Tiền mặt": 190_000 });
  });

  it("ví giữ tiền không xóa được; tiêu bớt tiền trong ví thì báo thiếu", async () => {
    const l = await newLedger();
    const { id } = await createGoal(l.user, goal({ name: "Xe máy", icon: "bike" }));
    const holder = (await getGoal(l.user, id)).wallet!.id;
    await expect(removeWallet(l.user.id, holder)).rejects.toThrow("giữ tiền cho mục tiêu");
    await addGoalEntry(l.user, id, { kind: "deposit", amount: 300_000, date: DAY, walletId: l.bank, note: "" });
    expect((await listGoals(l.user)).shortfalls).toEqual([]);
    await l.spend(100_000, DAY, l.food, holder);
    expect((await listGoals(l.user)).shortfalls).toEqual([{ wallet: { id: holder, name: "Tiết kiệm" }, balance: 200_000, held: 300_000 }]);
  });

  it("đang góp đứng trước, hạn sớm lên đầu; đã mua nằm cuối", async () => {
    const l = await newLedger();
    const late = await createGoal(l.user, goal({ name: "Không hạn" }));
    const soon = await createGoal(l.user, goal({ name: "Hạn sớm", deadline: "2027-03-01", walletId: l.cash }));
    const far = await createGoal(l.user, goal({ name: "Hạn xa", deadline: "2028-01-01", walletId: l.cash }));
    const done = await createGoal(l.user, goal({ name: "Đã mua", walletId: l.cash, target: 1000 }));
    await addGoalEntry(l.user, done.id, { kind: "purchase", amount: 1000, date: DAY, walletId: l.cash, categoryId: l.shop, note: "" });
    expect((await listGoals(l.user)).items.map((g) => g.id)).toEqual([soon.id, far.id, late.id, done.id]);
  });
});
