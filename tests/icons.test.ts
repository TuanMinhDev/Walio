import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATEGORY_COLORS } from "@/lib/category-colors";
import { CATEGORY_ICONS, ICON_GROUPS, foldText, iconLabel, iconWords, isIconName, suggestIcon } from "@/lib/category-icons";

describe("bộ hình", () => {
  it("mỗi hình có file, có màu, có nhãn và chỉ nằm trong một nhóm", () => {
    expect(CATEGORY_ICONS.length).toBe(new Set(CATEGORY_ICONS).size);
    expect(ICON_GROUPS.flatMap((g) => g.icons)).toEqual(CATEGORY_ICONS);
    for (const name of CATEGORY_ICONS) {
      // "coin" là đồng xu chữ đ tự vẽ, không có file.
      if (name !== "coin") expect(existsSync(`public/stickers/${name}.webp`), name).toBe(true);
      expect(CATEGORY_COLORS[name], name).toBeDefined();
      expect(iconLabel(name), name).not.toBe(name);
    }
    expect(Object.keys(CATEGORY_COLORS).sort()).toEqual([...CATEGORY_ICONS].sort());
    expect(isIconName("noodles")).toBe(true);
    expect(isIconName("khong-co")).toBe(false);
  });

  it("một từ khóa chỉ thuộc một hình", () => {
    const owner = new Map<string, string>();
    const clashes: string[] = [];
    for (const name of CATEGORY_ICONS) {
      for (const word of iconWords(name)) {
        const seen = owner.get(word);
        if (seen && seen !== name) clashes.push(`${word}: ${seen}, ${name}`);
        owner.set(word, name);
      }
    }
    expect(clashes).toEqual([]);
  });

  it("đoán hình theo ghi chú: từ khóa dài nhất thắng, khớp cả khi gõ không dấu", () => {
    const cases: [string, string | null][] = [
      ["Ăn phở", "noodles"], ["ăn bún bò Huế", "noodles"], ["Trà sữa", "bubble-tea"], ["tra sua", "bubble-tea"], ["Trà đá", "tea"],
      ["Cà phê sáng", "coffee"], ["ca phe", "coffee"], ["Mua cá", "fish"], ["Gà rán KFC", "chicken"], ["Bánh mì", "baguette"], ["Mì Ý", "spaghetti"],
      ["Lẩu với bạn", "hotpot"], ["Tập gym", "gym"], ["đi bida", "billiards"], ["Cắt tóc", "barber"], ["Mừng cưới Lan", "wedding"],
      ["Đổ xăng", "fuel"], ["Grab về nhà", "taxi"], ["Tiền điện tháng 12", "zap"], ["Mua điện thoại", "smartphone"], ["Thuốc lá", "cigarette"],
      ["Mua thuốc cảm", "heart-pulse"], ["Shopee", "package"], ["Lương tháng 12", "briefcase"], ["Đi chợ", "cart"], ["Ăn trưa", "utensils"],
      ["do xang", "fuel"], ["cat toc", "barber"], ["Tap gym", "gym"],
      // Không dấu mà chỉ một tiếng ngắn thì không đoán, tránh nhầm cho/chợ, ban/bán/bạn.
      ["", null], ["Chuyển khoản cho mẹ", null], ["chuyen khoan cho me", null], ["an voi ban", null], ["xyz", null],
    ];
    for (const [note, icon] of cases) expect(suggestIcon(note), note).toBe(icon);
  });

  it("bỏ dấu tiếng Việt, kể cả chữ đ", () => {
    expect(foldText("Đổ Xăng, ĐI CHỢ!")).toBe("do xang di cho");
  });
});
