import type { CategoryIconName } from "../../src/lib/category-icons";
import type { CategoryType } from "../../src/lib/types";
import { db } from "../../src/server/db";

type Sub = [id: number, name: string, icon: CategoryIconName];
type Main = [name: string, type: CategoryType, icon: CategoryIconName, subs: Sub[]];

/**
 * Danh mục mặc định. Danh mục phụ có id cố định từ 1001 để mọi DB (DB chung, kho riêng) cùng một bộ id:
 * giao dịch trỏ đúng khi chuyển sổ qua lại. Thêm danh mục phụ mới thì lấy id kế tiếp, không đổi id đã có.
 */
const DEFAULTS: Main[] = [
  ["Ăn uống", "expense", "utensils", [
    [1001, "Cà phê", "coffee"], [1002, "Trà sữa", "bubble-tea"], [1003, "Nước ép, sinh tố", "beverage-box"], [1004, "Nước ngọt", "cup-straw"],
    [1005, "Ăn sáng", "baguette"], [1006, "Cơm", "rice"], [1007, "Nhà hàng", "restaurant"], [1008, "Ăn vặt", "oden"],
    [1009, "Đi chợ, siêu thị", "cart"], [1010, "Bia rượu", "beer"],
  ]],
  ["Nhà cửa", "expense", "house", [
    [1011, "Tiền thuê nhà", "key"], [1012, "Đồ gia dụng", "couch"], [1013, "Dọn dẹp, giặt ủi", "broom"], [1014, "Sửa nhà", "repair"],
  ]],
  ["Hóa đơn", "expense", "zap", [
    [1015, "Điện", "zap"], [1016, "Nước", "water"], [1017, "Internet", "globe"], [1018, "Điện thoại", "phone"], [1019, "Truyền hình", "television"], [1020, "Gas", "fire"],
  ]],
  ["Đi lại", "expense", "bike", [
    [1021, "Đổ xăng", "fuel"], [1022, "Xe máy", "bike"], [1023, "Ô tô", "car"], [1024, "Gửi xe", "parking"],
    [1025, "Grab, taxi", "taxi"], [1026, "Xe buýt", "bus"], [1027, "Sửa xe", "wrench"], [1028, "Vé tàu, máy bay", "plane"],
  ]],
  ["Mua sắm", "expense", "shopping-bag", [
    [1029, "Quần áo", "shirt"], [1030, "Giày dép", "shoe"], [1031, "Mỹ phẩm", "beauty"], [1032, "Đồ điện tử", "headphone"], [1033, "Mua online", "package"],
  ]],
  ["Giải trí", "expense", "clapperboard", [
    [1034, "Xem phim", "popcorn"], [1035, "Du lịch", "beach"], [1036, "Game", "game"], [1037, "Thể thao", "soccer"], [1038, "Nhạc, karaoke", "music"], [1039, "Tiệc tùng", "party"],
  ]],
  ["Sức khỏe", "expense", "heart-pulse", [
    [1040, "Thuốc", "heart-pulse"], [1041, "Khám bệnh", "hospital"], [1042, "Nha khoa", "tooth"], [1043, "Bảo hiểm", "shield"],
  ]],
  ["Khác", "expense", "tag", [
    [1044, "Quà tặng", "gift"], [1045, "Hiếu hỉ", "ring"], [1046, "Học hành", "graduation-cap"], [1047, "Sách", "book"],
    [1048, "Con cái", "baby"], [1049, "Thú cưng", "paw-print"], [1050, "Từ thiện", "handshake"],
  ]],
  ["Lương", "income", "briefcase", []],
  ["Làm thêm", "income", "laptop", []],
  ["Thưởng", "income", "gift", [[1051, "Lì xì", "lixi"]]],
  ["Thu khác", "income", "hand-coins", [[1052, "Lãi, đầu tư", "invest"], [1053, "Bán đồ", "coin"]]],
];

/** Chạy lại được: danh mục chính đã có (theo tên và loại) và danh mục phụ đã có (theo id) thì bỏ qua. */
export async function seedCategories() {
  const key = (type: string, name: string) => `${type}:${name}`;
  const existing = await db.category.findMany({ where: { userId: null, parentId: null }, select: { id: true, name: true, type: true } });
  const has = new Set(existing.map((c) => key(c.type, c.name)));
  const mains = DEFAULTS.filter(([name, type]) => !has.has(key(type, name))).map(([name, type, icon]) => ({ name, type, icon }));
  if (mains.length) await db.category.createMany({ data: mains });

  const ids = new Map((await db.category.findMany({ where: { userId: null, parentId: null }, select: { id: true, name: true, type: true } })).map((c) => [key(c.type, c.name), c.id]));
  const wanted = DEFAULTS.flatMap(([name, type, , subs]) => subs.map(([id, sub, icon]) => ({ id, name: sub, type, icon, parentId: ids.get(key(type, name))! })));
  const taken = await db.category.findMany({ where: { id: { in: wanted.map((s) => s.id) } }, select: { id: true, userId: true } });
  // Id đã thuộc danh mục riêng của ai đó thì không chèn được: báo ra để xử lý tay, không đè lên.
  const clash = taken.filter((c) => c.userId !== null).map((c) => c.id);
  if (clash.length) console.warn(`Bỏ qua danh mục phụ vì id đã có người dùng: ${clash.join(", ")}`);
  const done = new Set(taken.map((c) => c.id));
  const subs = wanted.filter((s) => !done.has(s.id));
  if (subs.length) await db.category.createMany({ data: subs });
  console.log(`Danh mục mặc định: thêm ${mains.length} chính, ${subs.length} phụ; đã có ${existing.length} chính, ${done.size - clash.length} phụ`);
}
