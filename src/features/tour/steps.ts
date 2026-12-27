/**
 * Các bước của lớp hướng dẫn ở Tổng quan, theo thứ tự. key khớp với thuộc tính data-tour của chỗ được chỉ.
 * Chỗ nào không có trên màn (chưa có ví, máy tính không có thanh dưới...) thì bước đó tự bỏ.
 * wide: lời trên màn rộng (từ 768 px), nơi menu trái thay cho thanh dưới.
 */
export type TourStep = { key: string; title: string; text: string; wide?: string };

export const TOUR_STEPS: TourStep[] = [
  { key: "balance", title: "Tổng tiền của bạn", text: "Cộng tiền trong tất cả các ví, kèm thu, chi tháng này. Đặt ngân sách thì có thêm số còn lại." },
  { key: "say", title: "Bấm Nói rồi nói tự nhiên", text: "Ví dụ “ăn trưa 45 nghìn tiền mặt”. Nói được cả tạo ví, chuyển tiền, tiết kiệm. Câu hiện ra, bấm Chốt rồi Làm mới thật sự ghi." },
  { key: "snap", title: "Chụp hóa đơn", text: "Chụp hoặc chọn ảnh, AI đọc tổng tiền, ngày, nơi mua. Đi ăn chung thì chia tiền luôn, app ghi ai còn nợ bạn." },
  { key: "type", title: "Tự gõ", text: "Thích gõ tay thì bấm đây, hoặc nút + ở giữa thanh dưới.", wide: "Thích gõ tay thì bấm đây, hoặc nút Thêm giao dịch ở đầu menu trái." },
  { key: "wallets", title: "Các ví của bạn", text: "Mỗi ví là một tờ tiền: tiền mặt, ngân hàng, ví điện tử, tiết kiệm. Bấm vào để thêm ví hay chuyển tiền giữa ví." },
  { key: "bell", title: "Thông báo", text: "Nhắc ghi chép, ngân sách sắp hết, lượt AI sắp hết đều hiện ở đây." },
  {
    key: "nav",
    title: "Đi tới các màn khác",
    text: "Giao dịch, Lưu trữ ảnh hóa đơn. Mục khác có Ví, Mục tiêu, Ngân sách, Khoản nợ, Báo cáo, Gói AI, Cài đặt.",
    wide: "Menu bên trái có Giao dịch, Ví, Mục tiêu, Ngân sách, Khoản nợ, Báo cáo, Lưu trữ ảnh hóa đơn, Gói AI và Cài đặt. Nút Thêm giao dịch ở trên cùng.",
  },
  { key: "fab", title: "Hỏi mình bất cứ gì", text: "Bấm vào mình để hỏi: “tháng này ăn uống hết bao nhiêu?”, “nên để dành thế nào?”." },
  { key: "help", title: "Quên thì bấm đây", text: "Bấm nút này lúc nào cũng được, mình dẫn lại từ đầu." },
];
