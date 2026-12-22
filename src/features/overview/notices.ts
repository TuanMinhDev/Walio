import { formatMoney, formatPercent } from "@/lib/money";
import type { Overview } from "@/lib/types";

export type Notice = { key: string; tone: "danger" | "warn" | "tint" | "good"; sticker: string; title: string; text: string; href: string };

/** Các thông báo ở Tổng quan, việc gấp đứng trước: vượt ngân sách, sắp hết, chưa ghi hôm nay, chưa đặt ngân sách. */
export function overviewNotices({ budget, recent, today }: Pick<Overview, "budget" | "recent" | "today">): Notice[] {
  const total = { name: "Cả tháng", spent: budget.spent, limit: budget.limit, status: budget.status };
  const watched = [...budget.items, ...(budget.limit ? [total] : [])];
  const notices: Notice[] = [];
  for (const i of watched.filter((w) => w.status === "over")) {
    notices.push({ key: `over-${i.name}`, tone: "danger", sticker: "ui-fire", href: "/ngan-sach", title: `${i.name} đã vượt ngân sách`, text: `Chi ${formatMoney(i.spent)} trên ${formatMoney(i.limit!)}, vượt ${formatMoney(i.spent - i.limit!)}` });
  }
  for (const i of watched.filter((w) => w.status === "near")) {
    notices.push({ key: `near-${i.name}`, tone: "warn", sticker: "ui-warning", href: "/ngan-sach", title: `${i.name} đã dùng ${formatPercent((i.spent / i.limit!) * 100)}`, text: `Còn ${formatMoney(i.limit! - i.spent)}${budget.daysLeft ? ` cho ${budget.daysLeft} ngày tới` : ""}` });
  }
  if (!recent.some((t) => t.date === today)) {
    notices.push({ key: "today", tone: "tint", sticker: "ui-memo", href: "/giao-dich/them", title: "Hôm nay bạn chưa ghi khoản nào", text: "Ghi ngay cho khỏi quên, chỉ mất vài giây" });
  }
  if (!budget.limit) {
    notices.push({ key: "no-budget", tone: "tint", sticker: "ui-target", href: "/ngan-sach", title: "Chưa đặt ngân sách tháng này", text: "Đặt hạn mức để được báo khi sắp chi quá" });
  }
  return notices;
}
