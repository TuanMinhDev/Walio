import { planOf, TIERS } from "@/lib/plans";
import type { AccountAi, AdminAiOrder, AdminAiOverview } from "@/lib/types";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { badRequest, notFound } from "@/server/http/errors";
import { creditOf, monthIn } from "./credit";
import { toOrderDto } from "./dto";
import { plansWithPopular } from "./orders";
import type { AccountAiInput, PlanInput } from "./schema";
import { payBank, pricingShowsTiers, savePayBank, savePricingShowsTiers } from "./settings";

/** Số liệu tháng của trang admin tính theo giờ Việt Nam (không có giờ mùa hè, lệch cố định +7). */
const APP_TZ = "Asia/Ho_Chi_Minh";
const DAY_MS = 86_400_000;
/** Đơn mở mã QR mà chưa báo chuyển còn hiện cho admin trong chừng này ngày. */
const OPEN_DAYS = 3;

const withUser = { user: { select: { id: true, name: true, phone: true, email: true, username: true } } } satisfies Prisma.AiOrderInclude;
type OrderWithUser = Prisma.AiOrderGetPayload<{ include: typeof withUser }>;
const toAdminOrder = ({ user, ...o }: OrderWithUser): AdminAiOrder => ({
  ...toOrderDto(o),
  user: { id: user.id, name: user.name, handle: user.phone ?? user.email ?? user.username ?? "" },
});

export async function adminAiOverview(now = new Date()): Promise<AdminAiOverview> {
  const month = monthIn(APP_TZ, now);
  const start = new Date(`${month}-01T00:00:00+07:00`);
  const [sold, used, pending, open, recent, plans, tiers, trial, everyone, custom, bank, showPricingTiers] = await Promise.all([
    db.aiOrder.aggregate({ where: { status: "paid", gift: false, decidedAt: { gte: start } }, _count: { _all: true }, _sum: { price: true } }),
    db.aiUsage.aggregate({ where: { month }, _sum: { voice: true, receipt: true, assistant: true } }),
    db.aiOrder.findMany({ where: { status: "pending" }, include: withUser, orderBy: { sentAt: "desc" } }),
    db.aiOrder.findMany({ where: { status: "open", createdAt: { gte: new Date(now.getTime() - OPEN_DAYS * DAY_MS) } }, include: withUser, orderBy: { createdAt: "desc" }, take: 20 }),
    db.aiOrder.findMany({ where: { status: { in: ["paid", "rejected"] }, decidedAt: { gte: new Date(now.getTime() - 30 * DAY_MS) } }, include: withUser, orderBy: { decidedAt: "desc" }, take: 20 }),
    plansWithPopular(),
    db.user.groupBy({ by: ["planTier"], where: { role: "user", planUntil: { gt: now } }, _count: { _all: true } }),
    db.user.count({ where: { role: "user", planTrial: true, planUntil: { gt: now } } }),
    db.user.count({ where: { role: "user" } }),
    db.user.findMany({ where: { role: "user", OR: [{ aiUnlimited: true }, { aiFreeMonthly: { not: null } }] }, select: { id: true, name: true, aiUnlimited: true, aiFreeMonthly: true }, orderBy: { name: "asc" } }),
    payBank(),
    pricingShowsTiers(),
  ]);
  const sum = used._sum;
  // Đang còn hạn theo từng hạng (kể cả dùng thử); còn lại là đã hết hạn.
  const active = Object.fromEntries(TIERS.map((t) => [t, tiers.find((r) => r.planTier === t)?._count._all ?? 0])) as Record<(typeof TIERS)[number], number>;
  const members = { ...active, trial, expired: everyone - TIERS.reduce((n, t) => n + active[t], 0) };
  return {
    month,
    stats: { orders: sold._count._all, revenue: sold._sum.price ?? 0, used: (sum.voice ?? 0) + (sum.receipt ?? 0) + (sum.assistant ?? 0) },
    pending: pending.map(toAdminOrder),
    open: open.map(toAdminOrder),
    recent: recent.map(toAdminOrder),
    plans,
    members,
    custom: custom.map((u) => ({ id: u.id, name: u.name, unlimited: u.aiUnlimited, free: u.aiFreeMonthly })),
    bank,
    showPricingTiers,
  };
}

export const createPlan = async (input: PlanInput) => {
  await db.aiPlan.create({ data: input });
};

export async function updatePlan(id: number, input: Partial<PlanInput>) {
  const { count } = await db.aiPlan.updateMany({ where: { id }, data: input });
  if (!count) throw notFound("gói");
}

/** Gói đã có người mua thì không xóa (đơn cũ còn trỏ tới), chỉ tắt Đang bán để ẩn. */
export async function deletePlan(id: number) {
  if (await db.aiOrder.count({ where: { planId: id } })) throw badRequest("Gói này đã có người mua. Tắt Đang bán để ẩn gói, đơn cũ vẫn giữ.");
  const { count } = await db.aiPlan.deleteMany({ where: { id } });
  if (!count) throw notFound("gói");
}

/** Bật, tắt phần gói Plus, Pro, Max trên trang Bảng giá. */
export async function savePricing(adminId: number, input: { showTiers: boolean }) {
  await savePricingShowsTiers(adminId, input.showTiers);
}

export async function saveBilling(adminId: number, input: { bank: { bin: string; account: string; holder: string } }) {
  await savePayBank(adminId, input.bank);
}

async function member(id: number) {
  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, role: true, timezone: true, aiFreeMonthly: true, aiUnlimited: true, planTier: true, planUntil: true, planTrial: true, planAiMonthly: true },
  });
  if (!user || user.role !== "user") throw notFound("tài khoản");
  return user;
}

/** Tab Gói của một người: gói đang dùng, lượt AI tháng này, các gói đã kích hoạt hoặc được tặng. */
export async function accountAi(id: number): Promise<AccountAi> {
  const user = await member(id);
  const [credit, orders] = await Promise.all([
    creditOf(user),
    db.aiOrder.findMany({ where: { userId: id, status: "paid" }, orderBy: [{ decidedAt: "desc" }, { id: "desc" }], take: 20 }),
  ]);
  const mode = user.aiUnlimited ? "unlimited" : user.aiFreeMonthly === null ? "default" : "custom";
  return { plan: planOf(user), planAi: user.planAiMonthly, credit, mode, custom: user.aiFreeMonthly, orders: orders.map(toOrderDto) };
}

/** Đặt lượt AI mỗi tháng riêng, thay cho lượt theo gói. Đổi giữa tháng thì tính luôn cho tháng này (lượt đã dùng giữ nguyên). */
export async function setAccountAi(id: number, input: AccountAiInput) {
  await member(id);
  const data =
    input.mode === "unlimited" ? { aiUnlimited: true }
    : input.mode === "default" ? { aiUnlimited: false, aiFreeMonthly: null }
    : { aiUnlimited: false, aiFreeMonthly: input.credits };
  await db.user.update({ where: { id }, data });
}
