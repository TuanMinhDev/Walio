import { randomInt } from "node:crypto";
import { Prisma, type AiOrder, type AiPlan } from "@/generated/prisma/client";
import { dayOf, planTitle } from "@/lib/ai-plans";
import { bankName } from "@/lib/banks";
import { formatMoney, formatNumber } from "@/lib/money";
import { renewedUntil, TIER_AI, TIER_NAMES } from "@/lib/plans";
import type { AiBank, AiPayment, CurrentUser, MyAiPlan, PlanTier } from "@/lib/types";
import { db } from "@/server/db";
import { badRequest, conflict, notFound } from "@/server/http/errors";
import { later, pushTo, pushToAdmins } from "../push/send";
import { creditOf } from "./credit";
import { toOrderDto, toPlanDto } from "./dto";
import type { GiftInput } from "./schema";
import { payBank } from "./settings";
import { vietQrImage } from "./vietqr";

type Owner = Pick<CurrentUser, "id" | "timezone" | "plan">;

/** Nội dung chuyển khoản "AI" kèm bốn ký tự, bỏ các chữ dễ nhầm (0 O 1 I L). */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const newCode = () => `AI ${Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;
/** Bấm lại đúng gói trong chừng này ngày thì dùng lại đơn cũ (cùng mã), không sinh đơn mới mỗi lần bấm. */
const REUSE_DAYS = 7;
const DAY_MS = 86_400_000;

/** Gói được mua nhiều nhất, từ 3 đơn đã cộng trở lên, có nhãn Nhiều người chọn. */
async function popularPlanId() {
  const counts = await db.aiOrder.groupBy({ by: ["planId"], where: { status: "paid", gift: false, planId: { not: null } }, _count: { _all: true } });
  const top = counts.sort((a, b) => b._count._all - a._count._all)[0];
  return top && top._count._all >= 3 ? top.planId : null;
}

export async function plansWithPopular(where: Prisma.AiPlanWhereInput = {}) {
  const [plans, popular] = await Promise.all([db.aiPlan.findMany({ where, orderBy: [{ isActive: "desc" }, { price: "asc" }, { id: "asc" }] }), popularPlanId()]);
  return plans.map((p) => toPlanDto(p, p.id === popular));
}

/** Màn Gói: gói đang dùng, lượt AI tháng này, các gói đang bán, lịch sử mua và được tặng. Đơn chỉ mở mã QR mà chưa báo chuyển thì không hiện. */
export async function myAiPlan(owner: Owner): Promise<MyAiPlan> {
  const [credit, plans, bank, history] = await Promise.all([
    creditOf(owner),
    plansWithPopular({ isActive: true, tier: { not: null } }),
    payBank(),
    db.aiOrder.findMany({ where: { userId: owner.id, status: { in: ["pending", "paid", "rejected"] } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 20 }),
  ]);
  return { plan: owner.plan, credit, plans, canBuy: bank !== null, history: history.map(toOrderDto) };
}

const snapshot = (plan: AiPlan) => ({ planId: plan.id, name: planTitle(plan.name, plan.days), tier: plan.tier, credits: plan.credits, price: plan.price, days: plan.days });

/** Mã chuyển khoản không được trùng: trùng (rất hiếm) thì sinh mã khác. */
async function createOrder(data: Omit<Prisma.AiOrderUncheckedCreateInput, "code">) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.aiOrder.create({ data: { ...data, code: newCode() } });
    } catch (error) {
      if (attempt < 4 && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
      throw error;
    }
  }
}

async function payment(order: AiOrder, bank: AiBank): Promise<AiPayment> {
  const qr = await vietQrImage({ bin: bank.bin, account: bank.account, amount: order.price, content: order.code! });
  return { order: toOrderDto(order), bank: { ...bank, name: bankName(bank.bin) }, qr };
}

async function bankOrFail() {
  const bank = await payBank();
  if (!bank) throw badRequest("Admin chưa nhập tài khoản nhận tiền nên chưa mua được, bạn thử lại sau nhé");
  return bank;
}

/**
 * Bấm mua một gói: tạo đơn kèm mã chuyển khoản riêng rồi trả mã QR. Đơn cùng gói còn mở thì dùng lại;
 * đơn chưa báo chuyển thì lấy lại giá và số lượt mới nhất của gói, đơn đã báo chuyển thì giữ nguyên.
 */
export async function startOrder(owner: Owner, planId: number): Promise<AiPayment> {
  const [plan, bank] = await Promise.all([db.aiPlan.findUnique({ where: { id: planId } }), bankOrFail()]);
  if (!plan) throw notFound("gói");
  if (!plan.isActive || !plan.tier) throw badRequest("Gói này đã ngừng bán, bạn chọn gói khác nhé");
  const since = new Date(Date.now() - REUSE_DAYS * DAY_MS);
  const existing = await db.aiOrder.findFirst({
    where: { userId: owner.id, planId, status: { in: ["open", "pending"] }, createdAt: { gte: since } },
    orderBy: { id: "desc" },
  });
  const order =
    existing?.status === "pending" ? existing
    : existing ? await db.aiOrder.update({ where: { id: existing.id }, data: snapshot(plan) })
    : await firstOpen(await createOrder({ userId: owner.id, ...snapshot(plan) }), since);
  return payment(order, bank);
}

/**
 * Hai lệnh mua cùng lúc (bấm hai lần, mạng chậm) có thể cùng tạo đơn. Giữ đơn tạo trước, xóa đơn vừa tạo,
 * để người dùng chỉ có một mã chuyển khoản cho mỗi gói.
 */
async function firstOpen(created: AiOrder, since: Date) {
  const first = await db.aiOrder.findFirst({
    where: { userId: created.userId, planId: created.planId, status: "open", createdAt: { gte: since } },
    orderBy: { id: "asc" },
  });
  if (!first || first.id === created.id) return created;
  await db.aiOrder.deleteMany({ where: { id: created.id, status: "open" } });
  return first;
}

async function ownOrder(owner: Owner, id: number) {
  const order = await db.aiOrder.findFirst({ where: { id, userId: owner.id } });
  if (!order || order.gift) throw notFound("đơn");
  return order;
}

/** Mở lại mã QR của một đơn chưa xong, ví dụ bấm vào đơn Chờ xác nhận trong lịch sử. */
export async function orderPayment(owner: Owner, id: number): Promise<AiPayment> {
  const order = await ownOrder(owner, id);
  if (order.status !== "open" && order.status !== "pending") throw badRequest("Đơn này đã xong, không cần chuyển khoản nữa");
  return payment(order, await bankOrFail());
}

/** Người dùng bấm Tôi đã chuyển khoản: đơn vào danh sách Chờ xác nhận của admin. Bấm lại lần nữa không đổi gì. */
export async function markSent(owner: Owner, id: number) {
  const { count } = await db.aiOrder.updateMany({ where: { id, userId: owner.id, status: "open" }, data: { status: "pending", sentAt: new Date() } });
  const order = await ownOrder(owner, id);
  if (!count && order.status !== "pending") throw conflict("Đơn này đã được xử lý rồi");
  if (count) later(() => notifyAdmins(order));
  return toOrderDto(order);
}

/** Hủy đơn chưa được xử lý. Admin đã cộng hoặc từ chối thì không hủy được. */
export async function cancelOrder(owner: Owner, id: number) {
  await ownOrder(owner, id);
  const { count } = await db.aiOrder.updateMany({ where: { id, userId: owner.id, status: { in: ["open", "pending"] } }, data: { status: "cancelled" } });
  if (!count) throw conflict("Đơn này admin đã xử lý nên không hủy được nữa");
}

type Tx = Prisma.TransactionClient;
const isMonthPlan = (p: AiPlan) => p.days >= 28 && p.days <= 31;

/** Gói tháng đang bán của một hạng, không có thì gói bất kỳ cùng hạng. */
async function sample(client: Tx, tier: PlanTier) {
  const plans = await client.aiPlan.findMany({ where: { tier, isActive: true }, orderBy: { days: "asc" } });
  return plans.find(isMonthPlan) ?? plans[0] ?? null;
}

/**
 * Bật một gói cho một người: đổi hạng, hạn mới, lượt AI mỗi tháng, thôi dùng thử. Trả hạn mới.
 * Khóa dòng tài khoản trước, để hai lần kích hoạt cùng lúc không đè hạn của nhau.
 */
async function activate(tx: Tx, userId: number, next: { tier: PlanTier; days: number; credits: number }, now: Date) {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { planTier: true, planUntil: true, planTrial: true } });
  let ratio = 1;
  if (user.planTier && user.planTier !== next.tier) {
    // Đổi hạng: ngày còn lại quy theo giá ngày của gói tháng mỗi hạng. Thiếu giá thì giữ nguyên số ngày.
    const from = await sample(tx, user.planTier);
    const to = await sample(tx, next.tier);
    if (from && to) ratio = from.price / from.days / (to.price / to.days);
  }
  const until = renewedUntil(user, next, ratio, now);
  await tx.user.update({ where: { id: userId }, data: { planTier: next.tier, planUntil: until, planTrial: false, planAiMonthly: next.credits } });
  return until;
}

const OPEN_STATUSES: AiOrder["status"][] = ["open", "pending"];

/**
 * Admin xác nhận đã nhận tiền hoặc từ chối kèm lý do. Gói thành viên: bật gói ngay, hạn nối tiếp gói đang dùng.
 * Gói lượt AI cũ: cộng lượt, hạn dùng tính từ lúc này.
 * Chỉ đổi được đơn còn mở hoặc đang chờ, nên hai admin bấm cùng lúc không cộng hai lần.
 */
export async function decideOrder(adminId: number, id: number, input: { action: "confirm" } | { action: "reject"; reason: string }) {
  const order = await db.aiOrder.findUnique({ where: { id } });
  if (!order || order.gift) throw notFound("đơn");
  const now = new Date();
  const where = { id, status: { in: OPEN_STATUSES } };
  const decided = { decidedById: adminId, decidedAt: now };
  const taken = (count: number) => {
    if (!count) throw conflict(order.status === "cancelled" ? "Người dùng đã hủy đơn này" : "Đơn này đã được xử lý rồi");
  };
  if (input.action === "reject") {
    taken((await db.aiOrder.updateMany({ where, data: { status: "rejected", note: input.reason, ...decided } })).count);
    notifyBuyer(order, `Đơn ${order.name} chưa được duyệt`, input.reason || "Mở app để xem lại đơn.");
    return;
  }
  const { tier } = order;
  if (!tier) {
    const data = { status: "paid" as const, remaining: order.credits, expiresAt: new Date(now.getTime() + order.days * DAY_MS), ...decided };
    taken((await db.aiOrder.updateMany({ where, data })).count);
    notifyBuyer(order, `Đã cộng ${formatNumber(order.credits)} lượt AI`, `Admin đã xác nhận đơn ${order.name}. Dùng tới ${dayOf(data.expiresAt.toISOString())}.`);
    return;
  }
  const until = await db.$transaction(async (tx) => {
    taken((await tx.aiOrder.updateMany({ where, data: { status: "paid", remaining: 0, ...decided } })).count);
    const end = await activate(tx, order.userId, { tier, days: order.days, credits: order.credits }, now);
    await tx.aiOrder.update({ where: { id }, data: { expiresAt: end } });
    return end;
  });
  notifyBuyer(order, `Gói ${TIER_NAMES[tier]} đã bật`, `Admin đã xác nhận đơn ${order.name}. Dùng tới ${dayOf(until.toISOString())}.`);
}

/** Báo người mua kết quả đơn của họ. */
const notifyBuyer = (order: AiOrder, title: string, body: string) => later(() => pushTo(order.userId, "plan", { title, body, url: "/goi-ai", tag: `order-${order.id}` }));

/** Người dùng vừa báo đã chuyển khoản: báo cho admin đi kiểm tiền. */
async function notifyAdmins(order: AiOrder) {
  const buyer = await db.user.findUnique({ where: { id: order.userId }, select: { name: true } });
  const body = `${buyer?.name ?? "Một người dùng"} báo đã chuyển ${formatMoney(order.price)} cho ${order.name}, nội dung ${order.code}.`;
  await pushToAdmins("orders", { title: "Có đơn mới chờ xác nhận", body, url: "/quan-tri/goi-ai", tag: `order-${order.id}` }, `order:${order.id}:sent`);
}

/**
 * Admin tặng một gói (bật ngay, như khi mua) hoặc lượt AI lẻ. Không tính tiền, hiện trong lịch sử của người đó là Admin tặng.
 * Lượt AI mỗi tháng của gói tặng lấy theo gói tháng cùng hạng đang bán.
 */
export async function giftAccount(adminId: number, userId: number, input: GiftInput) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user || user.role !== "user") throw notFound("tài khoản");
  const now = new Date();
  const base = { userId, gift: true, price: 0, days: input.days, status: "paid" as const, note: input.note, decidedById: adminId, decidedAt: now };
  if (input.kind === "plan") {
    const { tier, days } = input;
    const credits = (await sample(db, tier))?.credits ?? TIER_AI[tier];
    const until = await db.$transaction(async (tx) => {
      const end = await activate(tx, userId, { tier, days, credits }, now);
      await tx.aiOrder.create({ data: { ...base, name: `Gói ${TIER_NAMES[tier]}`, tier, credits, remaining: 0, expiresAt: end } });
      return end;
    });
    later(() => pushTo(userId, "plan", { title: `Admin tặng bạn gói ${TIER_NAMES[tier]}`, body: input.note || `Dùng tới ${dayOf(until.toISOString())}.`, url: "/goi-ai" }));
    return;
  }
  await db.aiOrder.create({
    data: { ...base, name: "Admin tặng", credits: input.credits, remaining: input.credits, expiresAt: new Date(now.getTime() + input.days * DAY_MS) },
  });
  later(() => pushTo(userId, "plan", { title: `Admin tặng bạn ${formatNumber(input.credits)} lượt AI`, body: input.note || `Dùng trong ${input.days} ngày.`, url: "/goi-ai" }));
}
