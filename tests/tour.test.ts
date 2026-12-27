import { describe, expect, it } from "vitest";
import { placeTip, scrollFor } from "@/lib/tour";

const PHONE = { width: 390, height: 844 };
const CARD = { width: 300, height: 210 };

describe("đặt thẻ lời hướng dẫn", () => {
  it("chỗ ở nửa trên thì thẻ nằm dưới, mũi nhọn chỉ giữa chỗ đó", () => {
    expect(placeTip({ left: 16, top: 164, width: 358, height: 124 }, PHONE, CARD)).toEqual({ side: "below", left: 45, top: 308, tail: 150 });
  });
  it("dưới không đủ chỗ thì thẻ nằm trên", () => {
    expect(placeTip({ left: 16, top: 369, width: 358, height: 352 }, PHONE, CARD)).toEqual({ side: "above", left: 45, top: 139, tail: 150 });
    expect(placeTip({ left: 12, top: 768, width: 366, height: 66 }, PHONE, CARD)).toMatchObject({ side: "above", top: 538 });
  });
  it("nút sát mép phải: thẻ giữ trong màn, mũi nhọn lệch về phía nút", () => {
    expect(placeTip({ left: 266, top: 26, width: 48, height: 48 }, PHONE, CARD)).toEqual({ side: "below", left: 74, top: 94, tail: 216 });
  });
  it("menu dọc của máy tính thì thẻ nằm bên phải", () => {
    expect(placeTip({ left: 0, top: 0, width: 88, height: 800 }, { width: 1280, height: 800 }, CARD)).toEqual({ side: "right", left: 108, top: 295, tail: 105 });
  });
  it("hai bên đều chật thì chọn bên rộng hơn và không lọt ra ngoài màn", () => {
    const place = placeTip({ left: 16, top: 150, width: 358, height: 250 }, { width: 390, height: 500 }, CARD);
    expect(place).toMatchObject({ side: "above", top: 56 });
    expect(place.top + CARD.height).toBeLessThanOrEqual(500);
  });
});

describe("cuộn tới chỗ đang chỉ", () => {
  it("đã thấy đủ chỗ và thẻ thì khỏi cuộn", () => {
    expect(scrollFor({ left: 16, top: 164, width: 358, height: 124 }, PHONE, CARD)).toBe(0);
    expect(scrollFor({ left: 0, top: 0, width: 88, height: 800 }, { width: 1280, height: 800 }, CARD)).toBe(0);
  });
  it("màn thấp: cuộn để chồng ví và thẻ lời cùng nằm gọn", () => {
    const view = { width: 390, height: 667 };
    const box = { left: 16, top: 369, width: 358, height: 352 };
    const delta = scrollFor(box, view, CARD);
    expect(delta).toBe(327);
    expect(placeTip({ ...box, top: box.top - delta }, view, CARD).side).toBe("below");
  });
  it("chỗ đã cuộn qua thì cuộn ngược lên, chỗ quá cao thì đưa mép trên lên gần đầu màn", () => {
    expect(scrollFor({ left: 16, top: -200, width: 358, height: 124 }, PHONE, CARD)).toBe(-445);
    expect(scrollFor({ left: 0, top: 300, width: 390, height: 900 }, PHONE, CARD)).toBe(276);
  });
});
