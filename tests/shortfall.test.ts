import { describe, expect, it } from "vitest";
import { findShortfalls, shortfallText } from "@/lib/shortfall";

const wallets = [
  { id: 1, name: "Tiền mặt", balance: 1_556_000 },
  { id: 3, name: "MoMo", balance: 110_000 },
  { id: 5, name: "Thẻ", balance: -50_000 },
];

describe("ví không đủ tiền", () => {
  it("đủ tiền thì không báo", () => {
    expect(findShortfalls([{ walletId: 1, amount: 85_000 }, { walletId: 3, amount: 110_000 }], wallets)).toEqual([]);
  });
  it("cộng dồn các khoản cùng ví trong một lần lưu", () => {
    expect(findShortfalls([{ walletId: 3, amount: 60_000 }, { walletId: 3, amount: 70_000 }], wallets)).toEqual([
      { walletId: 3, name: "MoMo", balance: 110_000, need: 130_000, after: -20_000 },
    ]);
  });
  it("khoản thu cùng ví bù cho khoản chi", () => {
    expect(findShortfalls([{ walletId: 3, amount: 240_000 }, { walletId: 3, amount: -200_000 }], wallets)).toEqual([]);
  });
  it("sửa khoản cũ thì gỡ số cũ ra trước: giảm số tiền thì không báo", () => {
    expect(findShortfalls([{ walletId: 3, amount: 120_000 }, { walletId: 3, amount: -240_000 }], wallets)).toEqual([]);
  });
  it("ví đang âm: chi thêm thì báo, không đụng tới thì không", () => {
    expect(findShortfalls([{ walletId: 5, amount: 10_000 }], wallets)).toMatchObject([{ walletId: 5, after: -60_000 }]);
    expect(findShortfalls([{ walletId: 1, amount: 10_000 }], wallets)).toEqual([]);
  });
  it("bỏ qua khoản chưa chọn ví", () => {
    expect(findShortfalls([{ walletId: null, amount: 9_000_000 }], wallets)).toEqual([]);
  });
  it("câu báo ngắn", () => {
    const [momo] = findShortfalls([{ walletId: 3, amount: 240_000 }], wallets);
    expect(shortfallText(momo)).toBe("MoMo chỉ còn 110.000đ, thiếu 130.000đ");
    const [card] = findShortfalls([{ walletId: 5, amount: 10_000 }], wallets);
    expect(shortfallText(card)).toBe("Thẻ không còn tiền, lưu thì ví âm 60.000đ");
  });
});
