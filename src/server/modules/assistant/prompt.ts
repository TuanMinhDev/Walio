import { formatDate, weekdayName } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { MonthReport, Overview } from "@/lib/types";
import type { ChatMessage } from "./schema";

const line = (label: string, value: string) => `- ${label}: ${value}`;

/** Tóm tắt sổ của người dùng thành chữ để AI trả lời dựa trên số thật. Không có tên đăng nhập hay email. */
export function ledgerSummary(overview: Overview, report: MonthReport) {
  const { budget } = overview;
  const month = Number(overview.month.slice(5));
  const parts = [
    `Hôm nay là ${weekdayName(overview.today)} ${formatDate(overview.today)}. Tháng này còn ${budget.daysLeft} ngày.`,
    `Tháng ${month}:`,
    line("Tổng thu", formatMoney(overview.income)),
    line("Tổng chi", formatMoney(overview.expense)),
    line("Chi cả tháng trước", formatMoney(overview.previousExpense)),
    line("Chi trung bình mỗi ngày", formatMoney(report.averagePerDay)),
    line("Tổng số dư các ví", formatMoney(overview.totalBalance)),
    "Các ví:",
    ...overview.wallets.map((w) => line(w.name, formatMoney(w.balance))),
  ];
  if (budget.limit > 0) {
    parts.push(`Ngân sách tháng ${month}: đã chi ${formatMoney(budget.spent)} trên ${formatMoney(budget.limit)}.`);
    parts.push(...budget.items.filter((i) => i.limit).map((i) => line(i.name, `${formatMoney(i.spent)} trên ${formatMoney(i.limit!)}`)));
  } else {
    parts.push("Người dùng chưa đặt ngân sách tháng này.");
  }
  if (report.categories.length) {
    parts.push("Chi theo danh mục (tháng này, tháng trước):");
    const amounts = (c: { current: number; previous: number }) => `${formatMoney(c.current)}, ${formatMoney(c.previous)}`;
    parts.push(...report.categories.flatMap((c) => [line(c.name, amounts(c)), ...c.children.map((child) => `  ${line(child.name, amounts(child))}`)]));
  }
  if (report.largest) parts.push(`Khoản chi lớn nhất tháng: ${report.largest.note || report.largest.category?.name || "không tên"}, ${formatMoney(report.largest.amount)}.`);
  if (overview.recent.length) {
    parts.push("Các giao dịch gần đây:");
    parts.push(...overview.recent.map((t) => line(`${formatDate(t.date)} ${t.type === "income" ? "thu" : t.type === "expense" ? "chi" : "chuyển ví"}`, `${t.note || t.category?.name || "không tên"}, ${formatMoney(t.amount)}`)));
  }
  return parts.join("\n");
}

export const systemPrompt = (summary: string) => `Bạn là trợ lý trong app Quản Lý Chi Tiêu, giúp người dùng hiểu tiền của họ và tiêu hợp lý hơn.
Trả lời bằng tiếng Việt, thân thiện, ngắn gọn (thường 2 tới 6 câu), viết hoa đầu câu và tên riêng như văn viết bình thường, không dùng markdown, không dùng dấu * hay #. Cần liệt kê thì xuống dòng và bắt đầu bằng dấu gạch ngang.
Chỉ dùng số liệu trong phần "Sổ của người dùng" bên dưới. Không có số liệu để trả lời thì nói rõ là sổ chưa có, không tự đoán số.
Số tiền viết kiểu 1.250.000đ. Bạn không ghi, sửa hay xóa giao dịch được: người dùng muốn ghi thì chỉ họ bấm nút Thêm, Nói để ghi hoặc Chụp hóa đơn.
Không khuyên đầu tư vào sản phẩm cụ thể. Câu hỏi không liên quan tới tiền bạc cá nhân thì từ chối nhẹ nhàng và gợi ý hỏi về chi tiêu.
suggestions: 2 hoặc 3 câu hỏi tiếp theo ngắn (dưới 45 ký tự) mà người dùng có thể muốn hỏi, viết như lời người dùng, viết hoa chữ đầu và có dấu hỏi.

Sổ của người dùng:
${summary}`;

/** Cuộc trò chuyện thành một đoạn chữ cho AI đọc. */
export const conversationText = (messages: ChatMessage[]) =>
  `${messages.map((m) => `${m.role === "user" ? "Người dùng" : "Trợ lý"}: ${m.text}`).join("\n")}\nTrợ lý:`;
