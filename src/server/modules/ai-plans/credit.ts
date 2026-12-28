import { Prisma, type AiUsage } from "@/generated/prisma/client";
import { NEWS_DAYS, shortDate } from "@/lib/ai-plans";
import { addMonths, formatMonth, todayIn } from "@/lib/dates";
import { planOf } from "@/lib/plans";
import type { AiCredit, AiCreditBrief, AiKind, AiPack, CurrentUser } from "@/lib/types";
import { db } from "@/server/db";
import { AppError } from "@/server/http/errors";
import { toOrderDto, toPack } from "./dto";

type Owner = Pick<CurrentUser, "id" | "timezone">;

/** Mã lỗi khi hết lượt AI: màn hình thấy mã này thì hiện thẻ Hết lượt thay vì báo lỗi. */
export const OUT_OF_CREDIT = 402;

/** Tháng tính lượt, theo múi giờ của người dùng: lượt của gói làm mới lúc 0 giờ ngày 1 giờ của họ. */
export const monthIn = (timezone: string, now = new Date()) => todayIn(timezone, now).slice(0, 7);

type Parts = {
  month: string;
  unlimited: boolean;
  freeQuota: number;
  usage: Pick<AiUsage, "freeUsed" | "voice" | "receipt" | "assistant"> | null;
  packs: AiPack[];
};

export function summarize({ month, unlimited, freeQuota, usage, packs }: Parts): AiCredit {
  const freeUsed = usage?.freeUsed ?? 0;
  const freeLeft = Math.max(0, freeQuota - freeUsed);
  const paidLeft = packs.reduce((sum, p) => sum + p.remaining, 0);
  return {
    month,
    resetOn: `${addMonths(month, 1)}-01`,
    unlimited,
    freeQuota,
    freeUsed,
    freeLeft,
    paidLeft,
    left: freeLeft + paidLeft,
    usage: { voice: usage?.voice ?? 0, receipt: usage?.receipt ?? 0, assistant: usage?.assistant ?? 0 },
    packs,
  };
}

/** Gói lượt AI cũ hoặc lượt admin tặng còn dùng được: đã cộng, còn lượt, chưa hết hạn. Gói sắp hết hạn đứng trước, cũng là gói bị trừ trước. */
const livePacks = (userId: number, now: Date) =>
  db.aiOrder.findMany({ where: { userId, status: "paid", remaining: { gt: 0 }, expiresAt: { gt: now } }, orderBy: [{ expiresAt: "asc" }, { id: "asc" }] });

/**
 * Lượt AI tháng này của một người. freeQuota là lượt mỗi tháng của gói đang dùng (hết hạn thì 0),
 * hoặc số admin đặt riêng cho người đó.
 */
export async function creditOf(owner: Owner, now = new Date()): Promise<AiCredit> {
  const month = monthIn(owner.timezone, now);
  const [user, usage, packs] = await Promise.all([
    db.user.findUnique({ where: { id: owner.id }, select: { aiFreeMonthly: true, aiUnlimited: true, planTier: true, planUntil: true, planTrial: true, planAiMonthly: true } }),
    db.aiUsage.findUnique({ where: { userId_month: { userId: owner.id, month } } }),
    livePacks(owner.id, now),
  ]);
  const ofPlan = user && planOf(user, now).active ? user.planAiMonthly : 0;
  return summarize({ month, unlimited: user?.aiUnlimited ?? false, freeQuota: user?.aiFreeMonthly ?? ofPlan, usage, packs: packs.map(toPack) });
}

export function outOfCreditMessage(credit: Pick<AiCredit, "freeQuota" | "month" | "resetOn">) {
  return credit.freeQuota > 0
    ? `Bạn đã dùng hết ${credit.freeQuota} lượt AI của ${formatMonth(credit.month)}. Lượt mới có vào ngày ${shortDate(credit.resetOn)}, hoặc lên gói nhiều lượt hơn ở mục Gói.`
    : "Gói của bạn chưa có lượt AI hoặc đã hết hạn. Xem các gói ở mục Gói nhé.";
}

const COLUMN: Record<AiKind, Prisma.Sql> = { voice: Prisma.raw("voice"), receipt: Prisma.raw("receipt"), assistant: Prisma.raw("assistant") };

/**
 * Trừ một lượt sau khi AI làm xong: lượt của gói tháng này trước, hết thì lượt lẻ sắp hết hạn trước. Người không giới hạn chỉ được đếm.
 * Mỗi bước là một câu lệnh có điều kiện, nên hai lần dùng cùng lúc không trừ trùng một lượt.
 */
async function charge(owner: Owner, kind: AiKind, credit: AiCredit) {
  const { month } = credit;
  const userId = owner.id;
  const column = COLUMN[kind];
  // Một câu lệnh, để hai lần dùng AI cùng lúc không giành nhau tạo dòng của tháng.
  await db.$executeRaw`INSERT INTO ai_usage (user_id, month, ${column}, updated_at) VALUES (${userId}, ${month}, 1, NOW(3))
    ON DUPLICATE KEY UPDATE ${column} = ${column} + 1, updated_at = NOW(3)`;
  if (credit.unlimited) return;
  const usage = { userId, month };
  const free = await db.aiUsage.updateMany({ where: { ...usage, freeUsed: { lt: credit.freeQuota } }, data: { freeUsed: { increment: 1 } } });
  if (free.count) return;
  const now = new Date();
  for (const pack of await livePacks(userId, now)) {
    const took = await db.aiOrder.updateMany({ where: { id: pack.id, remaining: { gt: 0 }, expiresAt: { gt: now } }, data: { remaining: { decrement: 1 } } });
    if (took.count) {
      await db.aiUsage.updateMany({ where: usage, data: { paidUsed: { increment: 1 } } });
      return;
    }
  }
  // Hai lần dùng cùng lúc giành nhau lượt cuối: AI đã làm xong, ghi vào lượt của gói (vượt một lượt) chứ không báo lỗi.
  await db.aiUsage.updateMany({ where: usage, data: { freeUsed: { increment: 1 } } });
}

/**
 * Chạy một việc AI có tính lượt. Hết lượt thì chặn trước khi gọi AI (mã 402).
 * run ném lỗi (AI lỗi, đọc không ra, không phải hóa đơn) thì không trừ lượt.
 */
export async function withCredit<T>(owner: Owner, kind: AiKind, run: () => Promise<T>): Promise<T> {
  const credit = await creditOf(owner);
  if (!credit.unlimited && credit.left <= 0) throw new AppError(OUT_OF_CREDIT, outOfCreditMessage(credit));
  const result = await run();
  await charge(owner, kind, credit);
  return result;
}

/** Lượt AI gọn cho thẻ Hết lượt và chuông ở Tổng quan. */
export async function creditBrief(owner: Owner, now = new Date()): Promise<AiCreditBrief> {
  const since = new Date(now.getTime() - NEWS_DAYS * 86_400_000);
  const [credit, pending, news] = await Promise.all([
    creditOf(owner, now),
    db.aiOrder.findFirst({ where: { userId: owner.id, status: "pending" }, orderBy: { sentAt: "desc" } }),
    db.aiOrder.findMany({ where: { userId: owner.id, status: { in: ["paid", "rejected"] }, decidedAt: { gte: since } }, orderBy: { decidedAt: "desc" }, take: 3 }),
  ]);
  return {
    out: !credit.unlimited && credit.left <= 0,
    left: credit.left,
    unlimited: credit.unlimited,
    freeQuota: credit.freeQuota,
    month: credit.month,
    resetOn: credit.resetOn,
    pending: pending && { name: pending.name, credits: pending.credits },
    news: news.map(toOrderDto),
  };
}
