import { monthOf, todayIn } from "@/lib/dates";
import type { BudgetMonth, CurrentUser } from "@/lib/types";
import { db } from "@/server/db";
import { getBudgetMonth } from "../budgets/service";
import { later, pushTo, type PushMessage } from "./send";

type Owner = Pick<CurrentUser, "id" | "timezone">;
type Alert = { key: string; message: PushMessage };

/** Các mức vừa chạm của ngân sách tổng và từng danh mục: 100 là đã vượt, 80 là đã dùng từ 80%. Chỉ lấy mức cao nhất mỗi chỗ. */
export function budgetAlerts(budget: BudgetMonth): Alert[] {
  const month = Number(budget.month.slice(5));
  const left = budget.daysLeft > 0 ? `Còn ${budget.daysLeft} ngày nữa hết tháng, chi chậm lại một chút nhé.` : "Hôm nay là ngày cuối tháng.";
  const scopes = [
    { id: "all", name: null as string | null, spent: budget.spent, limit: budget.limit },
    ...budget.items.filter((i) => i.limit).map((i) => ({ id: String(i.categoryId), name: i.name, spent: i.spent, limit: i.limit! })),
  ];
  return scopes.flatMap(({ id, name, spent, limit }) => {
    if (!limit || spent < limit * 0.8) return [];
    const over = spent >= limit;
    const percent = Math.floor((spent / limit) * 100);
    const title = name
      ? over ? `${name} đã vượt ngân sách tháng ${month}` : `${name} đã dùng ${percent}% ngân sách tháng ${month}`
      : over ? `Đã vượt ngân sách tháng ${month}` : `Ngân sách tháng ${month} đã dùng ${percent}%`;
    const body = over ? (name ? `Ngân sách ${name} tháng này đã tiêu hết. Mở app xem lại nhé.` : "Bạn đã tiêu hết ngân sách tháng này. Mở app xem khoản nào tiêu nhiều nhé.") : left;
    return [{ key: `budget:${budget.month}:${id}:${over ? 100 : 80}`, message: { title, body, url: "/ngan-sach", tag: `budget-${id}` } }];
  });
}

/**
 * Sau khi ghi hoặc sửa khoản chi của tháng này: ngân sách mới chạm 80% hay vượt thì báo, mỗi mức một lần mỗi tháng.
 * Chạy trong kho của người dùng (để đọc sổ), gửi sau khi đã trả lời. Lỗi không làm hỏng việc lưu giao dịch.
 */
export async function checkBudgets(owner: Owner, dates: string[]) {
  try {
    const month = monthOf(todayIn(owner.timezone));
    if (!dates.some((d) => monthOf(d) === month)) return;
    if (!(await db.pushDevice.count({ where: { userId: owner.id } }))) return;
    const alerts = budgetAlerts(await getBudgetMonth(owner.id, month, todayIn(owner.timezone)));
    if (alerts.length) later(() => Promise.all(alerts.map((a) => pushTo(owner.id, "budget", a.message, a.key))));
  } catch (error) {
    console.error("Kiểm ngân sách để báo:", error);
  }
}
