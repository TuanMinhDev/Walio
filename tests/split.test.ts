import { describe, expect, it } from "vitest";
import { addPerson, ME, planSplit, shareNote } from "@/lib/split";

const base = { me: true, items: [], who: [], custom: {} };

describe("chia tiền hóa đơn", () => {
  it("chia đều: người khác làm tròn tới 1.000đ, phần lẻ vào bạn", () => {
    const plan = planSplit({ ...base, total: 230_000, others: ["Nam", "Chị Lan"], mode: "equal" });
    expect(plan.problem).toBeNull();
    expect(plan.mine).toBe(76_000);
    expect(plan.others.map((s) => s.amount)).toEqual([77_000, 77_000]);
  });

  it("chia đều khi bạn không có phần: người đầu gánh phần lẻ, cộng đủ tổng", () => {
    const plan = planSplit({ ...base, me: false, total: 100_000, others: ["Nam", "Lan", "Hà"], mode: "equal" });
    expect(plan.mine).toBe(0);
    expect(plan.others.map((s) => s.amount)).toEqual([34_000, 33_000, 33_000]);
  });

  it("chia đều số nhỏ hơn 1.000đ mỗi người thì chia đúng tới đồng", () => {
    const plan = planSplit({ ...base, total: 2_000, others: ["Nam", "Lan", "Hà"], mode: "equal" });
    expect(plan.problem).toBeNull();
    expect(plan.mine + plan.others.reduce((s, o) => s + o.amount, 0)).toBe(2_000);
  });

  it("theo món: món nhiều người thì chia đều món đó, ghi lại ai dùng món gì", () => {
    const items = [{ name: "Thịt ba chỉ", amount: 120_000 }, { name: "Rau muống", amount: 15_000 }, { name: "Bia 6 lon", amount: 95_000 }];
    const plan = planSplit({ ...base, total: 230_000, others: ["Nam", "Chị Lan"], mode: "items", items, who: [["Nam"], undefined, [ME, "Chị Lan"]] });
    expect(plan.problem).toBeNull();
    expect(plan.mine).toBe(52_500);
    expect(plan.myItems).toEqual(["Rau muống", "Bia 6 lon"]);
    expect(plan.others).toEqual([
      { person: "Nam", amount: 125_000, items: ["Thịt ba chỉ", "Rau muống"] },
      { person: "Chị Lan", amount: 52_500, items: ["Rau muống", "Bia 6 lon"] },
    ]);
  });

  it("theo món: tổng hóa đơn lệch tổng món thì phần chênh chia đều", () => {
    const items = [{ name: "Lẩu", amount: 300_000 }];
    const plan = planSplit({ ...base, total: 330_000, others: ["Nam", "Lan"], mode: "items", items, who: [undefined] });
    expect([plan.mine, ...plan.others.map((s) => s.amount)]).toEqual([110_000, 110_000, 110_000]);
  });

  it("theo món: người không dùng món nào thì báo, món không ai dùng thì báo", () => {
    const items = [{ name: "Phở", amount: 50_000 }];
    expect(planSplit({ ...base, total: 50_000, others: ["Nam"], mode: "items", items, who: [[ME]] }).problem).toBe("Nam chưa có món nào");
    expect(planSplit({ ...base, total: 50_000, others: ["Nam"], mode: "items", items, who: [[]] }).problem).toBe("Chọn người dùng Phở");
  });

  it("tự nhập: phần của bạn là phần còn lại, vượt tổng thì báo", () => {
    expect(planSplit({ ...base, total: 200_000, others: ["Nam"], mode: "custom", custom: { Nam: 150_000 } })).toMatchObject({ mine: 50_000, problem: null });
    expect(planSplit({ ...base, total: 200_000, others: ["Nam"], mode: "custom", custom: { Nam: 250_000 } }).problem).toBe("Phần của mọi người vượt tổng hóa đơn 50.000đ");
    expect(planSplit({ ...base, total: 200_000, others: ["Nam"], mode: "custom", custom: {} }).problem).toBe("Nhập phần của Nam");
    expect(planSplit({ ...base, me: false, total: 200_000, others: ["Nam"], mode: "custom", custom: { Nam: 150_000 } }).problem).toBe("Còn 50.000đ chưa chia cho ai");
  });

  it("phải có người cùng trả và tổng tiền", () => {
    expect(planSplit({ ...base, total: 100_000, others: [], mode: "equal" }).problem).toBe("Chọn ít nhất một người cùng trả");
    expect(planSplit({ ...base, total: 0, others: ["Nam"], mode: "equal" }).problem).toBe("Nhập tổng tiền hóa đơn");
  });

  it("ghi chú khoản nợ có nơi mua, ngày và món", () => {
    const share = { person: "Nam", amount: 125_000, items: ["Thịt ba chỉ", "Rau muống"] };
    expect(shareNote("Bách hóa Xanh Lá", "2026-12-24", share, 3, "items")).toBe("Bách hóa Xanh Lá 24/12: Thịt ba chỉ, Rau muống");
    expect(shareNote("", "2026-12-24", share, 3, "equal")).toBe("Hóa đơn 24/12, chia 3");
  });

  it("thêm người: bỏ trùng, không trùng tên Bạn", () => {
    expect(addPerson(["Nam"], "  chị   Lan ").list).toEqual(["Nam", "chị Lan"]);
    expect(addPerson(["Nam"], "nam").error).toBe("nam đã có trong danh sách");
    expect(addPerson([], "bạn").error).toBe("Bạn đã có trong danh sách rồi");
  });
});
