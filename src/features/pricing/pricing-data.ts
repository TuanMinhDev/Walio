/* Nội dung trang Bảng giá (/bang-gia). Trang giới thiệu để bán app, sửa giá ở đây. Câu nói mẫu đặt trong “ ” sẽ được tô đậm. */

export const PRICE_MONTH = "12/2026";

type CompareRow = { sticker: string; task: string; old: string; ai: string };
export const COMPARE: { title: string; rows: CompareRow[] }[] = [
  {
    title: "Ghi thu chi",
    rows: [
      { sticker: "ui-memo", task: "Ghi một khoản chi", old: "Mở màn nhập, gõ số tiền, chọn danh mục, ví, ngày", ai: "Nói “ăn sáng 30 nghìn”, AI điền sẵn, bạn bấm Lưu" },
      { sticker: "ui-mic", task: "Ghi nhiều khoản", old: "Nhập lần lượt từng khoản một", ai: "Một câu “cà phê 25k, đổ xăng 80k bằng thẻ” ra luôn 2 khoản" },
      { sticker: "ui-cash", task: "Cách nói số tiền", old: "Gõ đủ từng số, ví dụ 1200000", ai: "Hiểu cả “45 cành”, “1 củ 2”, “1 xị” như người nói chuyện" },
      { sticker: "ui-calendar", task: "Ngày và danh mục", old: "Mở lịch chọn ngày, lướt tìm danh mục", ai: "Nói “hôm qua uống trà sữa” là tự chọn đúng ngày và danh mục Trà sữa" },
      { sticker: "ui-camera", task: "Hóa đơn mua sắm", old: "Tự cộng rồi gõ lại tổng tiền", ai: "Chụp ảnh: AI đọc tổng tiền, ngày, nơi mua và từng món, giữ luôn ảnh" },
      { sticker: "ui-warning", task: "Nói thiếu ý", old: "Thiếu ô nào thì báo lỗi, phải nhập lại", ai: "AI hỏi lại “Trả bằng ví nào?”, bạn chọn là ghi tiếp" },
    ],
  },
  {
    title: "Việc khác, chỉ cần nói",
    rows: [
      { sticker: "ui-transfer", task: "Tạo ví, chuyển tiền", old: "Vào từng màn, bấm nhiều bước", ai: "Nói “chuyển 500k từ ngân hàng sang tiền mặt”" },
      { sticker: "ui-target", task: "Góp quỹ, mục tiêu", old: "Vào Mục tiêu, chọn quỹ, nhập số tiền", ai: "Nói “góp 1 triệu vào quỹ laptop”" },
      { sticker: "hand-coins", task: "Cho vay, trả nợ", old: "Vào mục Nợ, điền tên, số tiền, hạn trả", ai: "Nói “cho Nam vay 200k, cuối tháng trả”" },
      { sticker: "pencil", task: "Sửa khoản đã ghi", old: "Tìm lại trong danh sách rồi sửa", ai: "Nói “sửa cà phê sáng nay thành 30k”" },
      { sticker: "ui-handshake", task: "Chia tiền với bạn bè", old: "Tự tính, tự nhớ ai còn nợ", ai: "Chia đều hoặc theo món, app ghi phần của bạn và khoản bạn bè nợ" },
    ],
  },
  {
    title: "Hiểu tiền của mình",
    rows: [
      { sticker: "mascot", task: "Hỏi về chi tiêu", old: "Tự xem biểu đồ, tự so sánh", ai: "Hỏi Trợ lý “tháng này tiêu nhiều nhất vào đâu?”, trả lời theo sổ của bạn" },
      { sticker: "ui-bulb", task: "Lời khuyên tiêu tiền", old: "Không có, tự rút ra", ai: "Trợ lý so với tháng trước và ngân sách, gợi ý nên bớt khoản nào" },
    ],
  },
  {
    title: "Chi phí",
    rows: [{ sticker: "coin", task: "Chi phí chạy app", old: "Chủ yếu là tiền máy chủ", ai: "Thêm phí AI cho mỗi lượt dùng, đã tính vào giá gói" }],
  },
];

/** Mua dài hạn: trả một lần. Lượt AI từ tháng 19 bằng nửa giá mua theo gói. */
export const LONG_TERM = {
  price: "5.000.000đ",
  feature: "100.000đ",
  perks: ["AI miễn phí trong 18 tháng đầu", "2 tháng đầu: chỉnh sửa, thêm tính năng theo yêu cầu, không tính phí", "Từ tháng 19, lượt AI chỉ bằng nửa giá mua theo gói"],
  half: [
    { credits: "100 lượt", was: "70.000đ", now: "35.000đ" },
    { credits: "250 lượt", was: "129.000đ", now: "64.500đ" },
    { credits: "450 lượt", was: "249.000đ", now: "124.500đ" },
  ],
};

export type PriceTier = { name: string; month: string; year: string; ai: string; photos: string; highlight?: boolean };
export const TIERS: PriceTier[] = [
  { name: "Plus", month: "70.000đ", year: "840.000đ", ai: "100 lượt", photos: "5 ảnh" },
  { name: "Pro", month: "129.000đ", year: "1.548.000đ", ai: "250 lượt", photos: "10 ảnh", highlight: true },
  { name: "Max", month: "249.000đ", year: "2.988.000đ", ai: "450 lượt", photos: "20 ảnh" },
];

/** Có hay không ở Plus, Pro, Max. */
export const FEATURES: { title: string; rows: [string, [boolean, boolean, boolean]][] }[] = [
  {
    title: "Ghi sổ",
    rows: [
      ["Ghi thu chi, nhiều ví, chuyển tiền giữa các ví", [true, true, true]],
      ["Ngân sách tháng, mục tiêu tiết kiệm, khoản nợ", [true, true, true]],
      ["Báo cáo, biểu đồ, xuất sổ ra file Excel", [true, true, true]],
      ["Lưu ảnh kèm khoản chi", [true, true, true]],
      ["Thông báo nhắc ghi sổ, đăng nhập Face ID, vân tay", [true, true, true]],
    ],
  },
  {
    title: "AI",
    rows: [
      ["Nói để ghi thu chi", [true, true, true]],
      ["Chụp hóa đơn, AI đọc tổng tiền và từng món", [false, true, true]],
      ["Chia tiền hóa đơn với bạn bè", [false, true, true]],
      ["Nói để tạo ví, chuyển tiền, góp quỹ, ghi nợ, sửa khoản", [false, true, true]],
      ["Trợ lý hỏi đáp về tiền của bạn", [false, true, true]],
    ],
  },
];

export const PLAN_NOTES = { yes: ["Nâng cấp lên gói cao hơn bất cứ lúc nào, chỉ trả phần chênh lệch cho số ngày còn lại", "Hết gói vẫn xem và xuất được sổ cũ, gia hạn là ghi tiếp"], no: "Không gồm chỉnh sửa, làm tính năng riêng theo yêu cầu", feature: "250.000đ" };

export const QUICK: { label: string; long: string; plan: string; strong?: boolean }[] = [
  { label: "Trả trước", long: "Một lần 5.000.000đ", plan: "Theo tháng hoặc năm, từ 70.000đ" },
  { label: "Phí AI", long: "Miễn phí 18 tháng, sau đó bằng 50% giá gói", plan: "Đã gồm trong gói" },
  { label: "Chỉnh sửa theo yêu cầu", long: "Miễn phí trong 2 tháng đầu", plan: "Không có" },
  { label: "Làm tính năng mới", long: "100.000đ / tính năng", plan: "250.000đ / tính năng", strong: true },
  { label: "Hợp với", long: "Người muốn trả một lần, dùng lâu dài", plan: "Người muốn dùng ngay, trả ít mỗi tháng" },
];

/** Dòng cuối mục Liên hệ mua. */
export const REFERRAL = { rate: "10%", text: "Giới thiệu người mua app, hoặc người cần làm app, web: bạn nhận hoa hồng" };
