import { addDays, formatDate, fromDbDate, todayIn, toDbDate } from "@/lib/dates";
import { dayOf } from "@/lib/ai-plans";
import { formatNumber } from "@/lib/money";
import { daysLeft, planName, planOf, RENEW_DAYS } from "@/lib/plans";
import { parseOff } from "@/lib/push";
import type { UserPlan } from "@/lib/types";
import { db } from "@/server/db";
import { ledger, withLedger } from "@/server/ledger/context";
import { ledgerFor } from "@/server/ledger/resolve";
import { pushTo } from "./send";

const HOUR = 3600_000;
const RAN_KEY = "push_daily_ran";

/** Nhắc ghi sổ: hôm nay chưa có khoản nào ghi cho ngày hôm nay, cũng chưa ghi khoản nào trong 20 giờ qua. */
async function remindEntry(userId: number, today: string, now: Date) {
  const count = await ledger().transaction.count({ where: { userId, OR: [{ transactionDate: toDbDate(today) }, { createdAt: { gte: new Date(now.getTime() - 20 * HOUR) } }] } });
  if (count) return 0;
  return pushTo(userId, "daily", { title: "Hôm nay bạn chưa ghi khoản nào", body: "Bấm Nói để ghi, nói một câu là xong.", url: "/tong-quan" }, `daily:${today}`);
}

/** Khoản nợ chưa trả xong đến hạn hôm nay hoặc ngày mai. */
async function remindDebts(userId: number, today: string) {
  const tomorrow = addDays(today, 1);
  const debts = await ledger().debt.findMany({ where: { userId, dueDate: { in: [toDbDate(today), toDbDate(tomorrow)] } }, include: { payments: { select: { amount: true } } } });
  let sent = 0;
  for (const d of debts) {
    if (d.payments.reduce((sum, p) => sum + p.amount, 0n) >= d.amount) continue;
    const due = fromDbDate(d.dueDate!);
    const when = due === today ? "Hôm nay" : "Ngày mai";
    const title = d.direction === "lent" ? `${when} ${d.person} hẹn trả bạn` : `${when} đến hạn trả nợ ${d.person}`;
    sent += await pushTo(userId, "debt", { title, body: `Hạn trả ${formatDate(due)}. Mở app để ghi khi đã trả.`, url: "/khoan-no", tag: `debt-${d.id}` }, `debt:${d.id}:${due}`);
  }
  return sent;
}

/** Gói thành viên sắp hết hạn: báo một lần khi còn từ 3 ngày, một lần khi còn 1 ngày. Gia hạn rồi thì hạn mới có khóa mới. */
async function remindPlan(userId: number, plan: UserPlan, now: Date) {
  if (!plan.active || !plan.until) return 0;
  const left = daysLeft(plan.until, now);
  if (left > RENEW_DAYS) return 0;
  const body = `Dùng tới ${dayOf(plan.until)}. Hết hạn thì sổ chỉ xem được, gia hạn để ghi tiếp nhé.`;
  return pushTo(userId, "plan", { title: `${plan.trial ? "" : "Gói "}${planName(plan)} còn ${left} ngày`, body, url: "/goi-ai", tag: "member-plan" }, `member:${plan.until}:${left <= 1 ? 1 : RENEW_DAYS}`);
}

/** Lượt AI lẻ còn mà hết hạn trong 3 ngày tới. */
async function remindPacks(userId: number, now: Date) {
  const packs = await db.aiOrder.findMany({ where: { userId, status: "paid", remaining: { gt: 0 }, expiresAt: { gt: now, lte: new Date(now.getTime() + 72 * HOUR) } } });
  let sent = 0;
  for (const p of packs) {
    const title = p.gift ? `Lượt AI được tặng sắp hết hạn` : `${p.name} sắp hết hạn`;
    sent += await pushTo(userId, "plan", { title, body: `Còn ${formatNumber(p.remaining)} lượt, dùng tới ${dayOf(p.expiresAt!.toISOString())}.`, url: "/goi-ai", tag: `pack-${p.id}` }, `pack:${p.id}:expire`);
  }
  return sent;
}

/**
 * Lịch tối (Vercel gọi lúc 20 giờ giờ Việt Nam): nhắc ghi sổ, nợ đến hạn, gói và lượt AI sắp hết hạn.
 * Chỉ xét người đã bật thông báo. Mỗi việc có khóa riêng nên chạy lại cũng không báo hai lần.
 */
export async function runDailyPush(now = new Date()) {
  const users = await db.user.findMany({ where: { role: "user", pushDevices: { some: {} } }, select: { id: true, email: true, name: true, timezone: true, currency: true, pushOff: true, planTier: true, planUntil: true, planTrial: true } });
  let sent = 0;
  const one = async (user: (typeof users)[number]) => {
    const off = parseOff(user.pushOff);
    const today = todayIn(user.timezone, now);
    const plan = planOf(user, now);
    // Gói hết hạn thì không ghi sổ được, nên không nhắc ghi.
    const noDaily = off.includes("daily") || !plan.active;
    try {
      const ledgerSent = noDaily && off.includes("debt") ? 0 : await withLedger(await ledgerFor(user), async () => {
        const a = noDaily ? 0 : await remindEntry(user.id, today, now);
        const b = off.includes("debt") ? 0 : await remindDebts(user.id, today);
        return a + b;
      });
      const packSent = off.includes("plan") ? 0 : (await remindPlan(user.id, plan, now)) + (await remindPacks(user.id, now));
      sent += ledgerSent + packSent;
    } catch (error) {
      console.error(`Lịch thông báo của tài khoản ${user.id}:`, error);
    }
  };
  // Mỗi người vài truy vấn tới DB ở xa: chạy 8 người một lúc để kịp giới hạn thời gian của Vercel.
  for (let i = 0; i < users.length; i += 8) await Promise.all(users.slice(i, i + 8).map(one));
  return { users: users.length, sent };
}

/** Giờ hiện tại ở Việt Nam (0–23). */
export const vnHour = (now = new Date()) => (now.getUTCHours() + 7) % 24;

/**
 * Lần gọi từ lịch. Có CRON_SECRET trên Vercel thì bắt đúng mã; không có thì chỉ chạy buổi tối (19–23 giờ) và mỗi ngày một lần,
 * nên ai gọi thử địa chỉ này cũng chỉ làm thông báo tới sớm hơn chút, không gửi lặp.
 */
export async function dailyFromCron(authorization: string | null, now = new Date()) {
  const secret = process.env.CRON_SECRET;
  if (secret ? authorization !== `Bearer ${secret}` : vnHour(now) < 19) return { skipped: "Chưa tới giờ" };
  const today = todayIn("Asia/Ho_Chi_Minh", now);
  const ran = await db.appSetting.findUnique({ where: { key: RAN_KEY } });
  if (ran?.value === today) return { skipped: "Hôm nay đã chạy" };
  const result = await runDailyPush(now);
  await db.appSetting.upsert({ where: { key: RAN_KEY }, create: { key: RAN_KEY, value: today }, update: { value: today } });
  return result;
}
