import { randomInt } from "node:crypto";
import { Prisma, type AiOrder, type AiPlan } from "@/generated/prisma/client";
import { bankName } from "@/lib/banks";
import type { AiBank, AiPayment, CurrentUser, MyAiPlan } from "@/lib/types";
import { db } from "@/server/db";
import { badRequest, conflict, notFound } from "@/server/http/errors";
import { creditOf } from "./credit";
import { toOrderDto, toPlanDto } from "./dto";
import { payBank } from "./settings";
import { vietQrImage } from "./vietqr";

type Owner = Pick<CurrentUser, "id" | "timezone">;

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

/** Màn Gói AI: lượt còn lại, các gói đang bán, lịch sử mua và được tặng. Đơn chỉ mở mã QR mà chưa báo chuyển thì không hiện. */
export async function myAiPlan(owner: Owner): Promise<MyAiPlan> {
  const [credit, plans, bank, history] = await Promise.all([
    creditOf(owner),
    plansWithPopular({ isActive: true }),
    payBank(),
    db.aiOrder.findMany({ where: { userId: owner.id, status: { in: ["pending", "paid", "rejected"] } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 20 }),
  ]);
  return { credit, plans, canBuy: bank !== null, history: history.map(toOrderDto) };
}

const snapshot = (plan: AiPlan) => ({ planId: plan.id, name: plan.name, credits: plan.credits, price: plan.price, days: plan.days });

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
  if (!plan.isActive) throw badRequest("Gói này đã ngừng bán, bạn chọn gói khác nhé");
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
  return toOrderDto(order);
}

/** Hủy đơn chưa được xử lý. Admin đã cộng hoặc từ chối thì không hủy được. */
export async function cancelOrder(owner: Owner, id: number) {
  await ownOrder(owner, id);
  const { count } = await db.aiOrder.updateMany({ where: { id, userId: owner.id, status: { in: ["open", "pending"] } }, data: { status: "cancelled" } });
  if (!count) throw conflict("Đơn này admin đã xử lý nên không hủy được nữa");
}

/**
 * Admin xác nhận đã nhận tiền (cộng lượt ngay, hạn dùng tính từ lúc này) hoặc từ chối kèm lý do.
 * Chỉ đổi được đơn còn mở hoặc đang chờ, nên hai admin bấm cùng lúc không cộng hai lần.
 */
export async function decideOrder(adminId: number, id: number, input: { action: "confirm" } | { action: "reject"; reason: string }) {
  const order = await db.aiOrder.findUnique({ where: { id } });
  if (!order || order.gift) throw notFound("đơn");
  const now = new Date();
  const data: Prisma.AiOrderUncheckedUpdateManyInput =
    input.action === "confirm"
      ? { status: "paid", remaining: order.credits, expiresAt: new Date(now.getTime() + order.days * DAY_MS), decidedById: adminId, decidedAt: now }
      : { status: "rejected", note: input.reason, decidedById: adminId, decidedAt: now };
  const { count } = await db.aiOrder.updateMany({ where: { id, status: { in: ["open", "pending"] } }, data });
  if (!count) throw conflict(order.status === "cancelled" ? "Người dùng đã hủy đơn này" : "Đơn này đã được xử lý rồi");
}

/** Admin tặng lượt: không tính tiền, cộng ngay, hiện trong lịch sử của người đó là Admin tặng. */
export async function giftCredits(adminId: number, userId: number, input: { credits: number; days: number; note: string }) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user || user.role !== "user") throw notFound("tài khoản");
  const now = new Date();
  await db.aiOrder.create({
    data: {
      userId, gift: true, name: "Admin tặng", credits: input.credits, price: 0, days: input.days, status: "paid", remaining: input.credits,
      expiresAt: new Date(now.getTime() + input.days * DAY_MS), note: input.note, decidedById: adminId, decidedAt: now,
    },
  });
}
