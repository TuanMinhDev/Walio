import { describe, expect, it } from "vitest";
import { actionsAiSchema, askOf, findByName, normalizeActions, type ActionContext } from "@/server/modules/smart-entry/actions";

const ctx: ActionContext = {
  today: "2026-12-25",
  categories: [
    { id: 1, name: "Ăn uống", type: "expense", parentId: null },
    { id: 2, name: "Khác", type: "expense", parentId: null },
    { id: 3, name: "Thu khác", type: "income", parentId: null },
  ],
  wallets: [{ id: 10, name: "Tiền mặt" }, { id: 11, name: "Vietcombank" }, { id: 12, name: "Ví MoMo" }],
  walletTypes: new Map([[10, "cash"], [11, "bank"], [12, "ewallet"]]),
  goals: [{ id: 5, name: "Laptop", saved: 2_000_000, target: 20_000_000 }],
  debts: [
    { id: 8, person: "Nam", direction: "lent", remaining: 100_000 },
    { id: 7, person: "Nam", direction: "lent", remaining: 200_000 },
    { id: 6, person: "Chị Lan", direction: "borrowed", remaining: 1_000_000 },
  ],
  recent: [{ id: 99, type: "expense", amount: 45_000, note: "Ăn trưa", categoryId: 1, walletId: 10, date: "2026-12-24", icon: "rice" }],
};
const parse = (raw: object) => normalizeActions(actionsAiSchema.parse(raw), ctx);

describe("việc nói ra", () => {
  it("tìm tên ví, mục tiêu không phân biệt dấu, chữ ví, quỹ", () => {
    expect(findByName("momo", ctx.wallets, (w) => w.name)?.id).toBe(12);
    expect(findByName("vietcom", ctx.wallets, (w) => w.name)?.id).toBe(11);
    expect(findByName("tien mat", ctx.wallets, (w) => w.name)?.id).toBe(10);
    expect(findByName("quỹ laptop", ctx.goals, (g) => g.name)?.id).toBe(5);
    expect(findByName("xe", ctx.goals, (g) => g.name)).toBeUndefined();
  });

  it("tạo ví rồi chuyển tiền sang ví mới trong cùng câu", () => {
    const actions = parse({
      wallets: [{ name: "Techcombank", type: "bank", openingBalance: 2_000_000 }, { name: "tiền mặt", type: "cash", openingBalance: 0 }],
      transfers: [{ amount: 500_000, from: "Vietcombank", to: "Techcombank", date: "2026-12-25", note: "" }, { amount: 1_000_000, from: null, to: "MoMo", date: "2099-01-01", note: "" }],
    });
    expect(actions).toEqual([
      { kind: "wallet", name: "Techcombank", type: "bank", openingBalance: 2_000_000 },
      { kind: "transfer", amount: 500_000, date: "2026-12-25", note: "", from: "w:11", to: "n:0" },
      // Không nói nguồn thì để trống cho ứng dụng hỏi; ngày tương lai thành hôm nay.
      { kind: "transfer", amount: 1_000_000, date: "2026-12-25", note: "", from: null, to: "w:12" },
    ]);
  });

  it("mục tiêu mới, góp vào mục tiêu cũ và mục tiêu vừa tạo", () => {
    const actions = parse({
      goals: [{ name: "Xe máy", icon: "bike", target: 30_000_000, deadline: "2027-06-30", wallet: null }, { name: "Quà", icon: "lạ", target: 1, deadline: "2020-01-01", wallet: "momo" }],
      goalEntries: [{ kind: "deposit", goal: "quỹ laptop", amount: 1_000_000, wallet: null, date: null }, { kind: "deposit", goal: "xe máy", amount: 500_000, wallet: "Vietcombank", date: null }],
    });
    expect(actions[0]).toEqual({ kind: "goal", name: "Xe máy", icon: "bike", target: 30_000_000, deadline: "2027-06-30", wallet: null });
    expect(actions[1]).toMatchObject({ icon: "piggy", deadline: null, wallet: "w:12" });
    expect(actions[2]).toEqual({ kind: "goalEntry", entry: "deposit", goal: "g:5", amount: 1_000_000, date: "2026-12-25", wallet: null });
    expect(actions[3]).toMatchObject({ goal: "n:0", wallet: "w:11" });
  });

  it("khoản nợ mới và lần trả: tìm khoản cũ nhất còn mở của đúng người, đúng chiều", () => {
    const actions = parse({
      debts: [{ direction: "lent", person: " Hà ", amount: 200_000, wallet: "tiền mặt", date: "2026-12-25", dueDate: "2026-12-01", note: "" }],
      debtPayments: [{ person: "nam", direction: "lent", amount: 100_000, wallet: null, date: null }, { person: "Lan", direction: "borrowed", amount: 500_000, wallet: "Vietcombank", date: null }, { person: "Tú", direction: null, amount: 1, wallet: null, date: null }],
    });
    expect(actions[0]).toEqual({ kind: "debt", direction: "lent", person: "Hà", amount: 200_000, date: "2026-12-25", dueDate: null, wallet: "w:10", note: "" });
    expect(actions[1]).toMatchObject({ kind: "payment", debtId: 7, person: "Nam" });
    expect(actions[2]).toMatchObject({ debtId: 6, person: "Chị Lan", wallet: "w:11" });
    expect(actions[3]).toMatchObject({ debtId: null, person: "Tú" });
  });

  it("sửa khoản đã ghi: chỉ đổi trường được nói, bỏ khoản không có trong danh sách hay không đổi gì", () => {
    const actions = parse({
      edits: [
        { transactionId: 99, type: null, amount: 50_000, note: null, categoryId: null, walletId: 12, date: null },
        { transactionId: 1234, type: null, amount: 1, note: null, categoryId: null, walletId: null, date: null },
        { transactionId: 99, type: null, amount: 45_000, note: null, categoryId: null, walletId: null, date: null },
      ],
    });
    expect(actions).toEqual([{
      kind: "edit", transactionId: 99,
      before: { type: "expense", amount: 45_000, note: "Ăn trưa", categoryId: 1, walletId: 10, date: "2026-12-24", icon: "rice" },
      after: { type: "expense", amount: 50_000, note: "Ăn trưa", categoryId: 1, walletId: 12, date: "2026-12-24", icon: "rice" },
    }]);
    // Đổi sang khoản thu thì danh mục chi cũ không hợp, lấy "Thu khác".
    expect(parse({ edits: [{ transactionId: 99, type: "income", amount: null, note: null, categoryId: null, walletId: null, date: null }] })[0]).toMatchObject({ after: { type: "income", categoryId: 3 } });
  });

  it("hỏi lại khi AI chưa rõ", () => {
    expect(askOf(actionsAiSchema.parse({ askQuestion: " Bạn muốn sửa khoản nào? ", askOptions: ["Ăn trưa 45.000đ", "", "Cà phê"] }))).toEqual({ question: "Bạn muốn sửa khoản nào?", options: ["Ăn trưa 45.000đ", "Cà phê"] });
    expect(askOf(actionsAiSchema.parse({}))).toBeNull();
  });
});
