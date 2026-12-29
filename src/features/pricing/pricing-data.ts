/*
 * Nội dung trang Bảng giá (/bang-gia). Câu nói mẫu đặt trong “ ” sẽ được tô đậm.
 * Giá gói Plus, Pro, Max không ghi ở đây: trang đọc từ các gói đang bán, admin sửa ở mục Gói.
 */
import type { PlanTier } from "@/lib/types";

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
    rows: [{ sticker: "coin", task: "Chi phí chạy app", old: "Chủ yếu là tiền máy chủ", ai: "Thêm phí AI cho mỗi lượt dùng, đã tính vào giá bạn trả" }],
  },
];

/** Mua dài hạn: trả một lần. Lượt AI từ tháng 19 bằng nửa giá mua theo gói. */
export const LONG_TERM = {
  price: "5.000.000đ",
  feature: "100.000đ",
  perks: ["AI miễn phí trong 18 tháng đầu", "2 tháng đầu: chỉnh sửa, thêm tính năng theo yêu cầu, không tính phí"],
  /** Dòng thứ ba: đang hiện giá gói thì so với gói, ẩn thì chỉ ghi giảm 50%. */
  half: { tiers: "Từ tháng 19, lượt AI chỉ bằng nửa giá mua theo gói", alone: "Từ tháng 19, phí AI giảm 50%" },
};

/** Gói được làm nổi trên trang. */
export const HIGHLIGHT_TIER: PlanTier = "pro";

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

/** fromPrice: ghi thêm “từ” giá tháng rẻ nhất đang bán. */
export const QUICK: { label: string; long: string; plan: string; strong?: boolean; fromPrice?: boolean }[] = [
  { label: "Trả trước", long: "Một lần 5.000.000đ", plan: "Theo tháng hoặc năm", fromPrice: true },
  { label: "Phí AI", long: "Miễn phí 18 tháng, sau đó bằng 50% giá gói", plan: "Đã gồm trong gói" },
  { label: "Chỉnh sửa theo yêu cầu", long: "Miễn phí trong 2 tháng đầu", plan: "Không có" },
  { label: "Làm tính năng mới", long: "100.000đ / tính năng", plan: "250.000đ / tính năng", strong: true },
  { label: "Hợp với", long: "Người muốn trả một lần, dùng lâu dài", plan: "Người muốn dùng ngay, trả ít mỗi tháng" },
];

/** Dòng cuối mục Liên hệ mua. */
export const REFERRAL = { rate: "10%", text: "Giới thiệu người mua app, hoặc người cần làm app, web: bạn nhận hoa hồng" };

/** Dải số nổi bật ngay dưới phần đầu trang. */
export const HIGHLIGHTS: { value: string; label: string }[] = [
  { value: "1 câu", label: "nói ra được nhiều khoản" },
  { value: "200+", label: "hình riêng cho từng khoản" },
  { value: "18 tháng", label: "AI miễn phí khi mua dài hạn" },
  { value: "2 tháng", label: "chỉnh sửa theo ý bạn, miễn phí" },
];

/** Vì sao nên dùng: điều người dùng được, không phải tên tính năng. */
export const BENEFITS: { sticker: string; title: string; text: string }[] = [
  { sticker: "ui-mic", title: "Ghi sổ trong vài giây", text: "Nói một câu hay chụp hóa đơn là xong, không phải gõ từng ô. Ghi nhanh thì ghi đều, sổ mới đúng." },
  { sticker: "ui-magnify", title: "Biết rõ tiền đi đâu", text: "Báo cáo theo tháng, theo danh mục. Hỏi Trợ lý là có câu trả lời theo đúng sổ của bạn." },
  { sticker: "ui-target", title: "Không tiêu lố ngân sách", text: "Đặt hạn mức cho từng mục. Chạm 80% là app nhắc, vượt là báo ngay lúc ghi." },
  { sticker: "piggy", title: "Để dành có mục tiêu", text: "Lập quỹ cho chiếc laptop, chuyến đi, quỹ khẩn cấp. Góp từng ít, nhìn thanh tiến độ đầy dần." },
  { sticker: "hand-coins", title: "Không quên ai nợ ai", text: "Ghi khoản cho vay, đi vay kèm hạn trả, đến hạn app nhắc. Đi ăn nhóm thì chia tiền, app ghi luôn phần bạn bè nợ." },
  { sticker: "ui-bell", title: "Không quên ghi", text: "Tối nào chưa ghi khoản nào, khoảng 20 giờ app gửi thông báo nhắc, như tin nhắn trên điện thoại." },
];

/** Trong app có gì, chia theo nhóm. */
export const INSIDE: { sticker: string; title: string; items: string[] }[] = [
  { sticker: "ui-sparkles", title: "AI làm thay", items: ["Nói để ghi, một câu ra nhiều khoản", "Chụp hóa đơn: đọc tổng tiền, ngày, nơi mua, từng món", "Nói để tạo ví, chuyển tiền, góp quỹ, sửa khoản cũ", "Trợ lý trả lời câu hỏi về tiền của bạn"] },
  { sticker: "ui-wallet", title: "Sổ thu chi đủ dùng", items: ["Nhiều ví: tiền mặt, ngân hàng, ví điện tử, tiết kiệm", "Danh mục và danh mục phụ, hơn 200 hình cho từng khoản", "Ngân sách tháng, mục tiêu tiết kiệm, khoản nợ", "Báo cáo, biểu đồ theo tháng"] },
  { sticker: "ui-photos", title: "Lưu ảnh theo ngày", items: ["Chụp món ăn, món đồ kèm số tiền là thành khoản chi", "Ảnh hóa đơn lưu cùng khoản chi", "Lịch tháng: mỗi ngày một ô ảnh, bấm để xem lại"] },
  { sticker: "ui-bell", title: "Nhắc như app thật", items: ["Nhắc ghi sổ buổi tối", "Báo ngân sách sắp hết, khoản nợ đến hạn", "Nhận thông báo trên Android và iPhone"] },
  { sticker: "shield", title: "Riêng tư, an toàn", items: ["Đăng nhập bằng mật khẩu, Face ID hoặc vân tay", "Sổ và ảnh lưu trên máy chủ đám mây, đổi máy không mất", "Xuất sổ ra file CSV mở bằng Excel, hoặc sao lưu toàn bộ"] },
  { sticker: "smartphone", title: "Dùng ở đâu cũng được", items: ["Mở bằng trình duyệt trên điện thoại hoặc máy tính", "Thêm vào màn hình chính là có biểu tượng như app", "Lần đầu có hướng dẫn từng bước, robot trợ lý chỉ chỗ"] },
];

/** Hợp với ai. */
export const FOR_WHO: { sticker: string; who: string; text: string }[] = [
  { sticker: "briefcase", who: "Người đi làm", text: "Muốn biết lương tháng này đi đâu, cuối tháng để dành được bao nhiêu." },
  { sticker: "graduation-cap", who: "Sinh viên", text: "Tiền tiêu có hạn, cần hạn mức để không cạn tiền giữa tháng." },
  { sticker: "house", who: "Người lo việc nhà", text: "Chợ búa, điện nước, học phí con: ghi nhanh, cuối tháng xem tốn vào đâu." },
  { sticker: "cheers", who: "Hay đi ăn nhóm", text: "Chụp hóa đơn rồi chia tiền, app nhớ giúp ai còn nợ bạn." },
];

/** Các bước mua. */
export const STEPS: { title: string; text: string }[] = [
  { title: "Nhắn Zalo", text: "Kể nhu cầu của bạn, được tư vấn cách mua hợp lý." },
  { title: "Chốt giá và tính năng", text: "Thống nhất giá và những chỗ bạn muốn chỉnh trong app." },
  { title: "Chuyển khoản", text: "Nhận thông tin chuyển khoản, có xác nhận rõ ràng." },
  { title: "Bắt đầu dùng", text: "Mua dài hạn: 2 tháng đầu chỉnh sửa, thêm tính năng miễn phí." },
];

/** Câu hỏi thường gặp. */
export const FAQ: { q: string; a: string }[] = [
  { q: "Có phải tải app trên CH Play hay App Store không?", a: "Không cần. Mở bằng trình duyệt trên điện thoại hoặc máy tính là dùng được. Thêm vào màn hình chính thì có biểu tượng và nhận thông báo như app." },
  { q: "Không quen nói, không dùng AI có ghi được không?", a: "Được. App vẫn có nhập tay đầy đủ: số tiền, danh mục, ví, ngày, ghi chú. AI chỉ giúp ghi nhanh hơn." },
  { q: "AI đọc sai thì sao?", a: "AI chỉ điền sẵn, bạn xem lại rồi mới bấm Lưu. Lưu rồi vẫn sửa, xóa hoặc hoàn tác được. AI lỗi hay ảnh không phải hóa đơn thì không trừ lượt." },
  { q: "Đổi điện thoại có mất dữ liệu không?", a: "Không. Sổ và ảnh lưu trên máy chủ đám mây, máy mới chỉ cần đăng nhập lại. Bạn cũng xuất được sổ ra file để giữ riêng." },
  { q: "Sau 18 tháng thì phí AI tính thế nào?", a: "Từ tháng 19 bạn trả lượt AI theo tháng, chỉ bằng nửa giá, chọn số lượt hợp nhu cầu. Giá từng mức nằm ở phần Mua dài hạn bên trên." },
  { q: "Muốn thêm tính năng riêng thì sao?", a: "Mua dài hạn được chỉnh sửa, thêm tính năng miễn phí trong 2 tháng đầu, sau đó 100.000đ mỗi tính năng." },
  { q: "Thanh toán thế nào?", a: "Chuyển khoản ngân hàng. Nhắn Zalo để nhận thông tin và được hỗ trợ." },
];
