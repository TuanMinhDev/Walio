import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { perCredit, shortDate, usageText } from "@/lib/ai-plans";
import { db } from "@/server/db";
import { AppError } from "@/server/http/errors";
import { accountAi, adminAiOverview, createPlan, deletePlan, setAccountAi } from "@/server/modules/ai-plans/admin";
import { creditBrief, creditOf, OUT_OF_CREDIT, summarize, withCredit } from "@/server/modules/ai-plans/credit";
import { cancelOrder, decideOrder, giftCredits, markSent, myAiPlan, newCode, startOrder } from "@/server/modules/ai-plans/orders";
import { bankSchema, holderName } from "@/server/modules/ai-plans/schema";
import { DEFAULT_FREE, saveFreeDefault, savePayBank } from "@/server/modules/ai-plans/settings";
import { crc16, vietQrPayload } from "@/server/modules/ai-plans/vietqr";
import { newUser } from "./helpers";

const SETTING_KEYS = ["ai_free_monthly", "ai_pay_bank"];
const BANK = { bin: "970436", account: "0123456789", holder: "NGUYEN VAN A" };
const DAY = 86_400_000;

/** Lỗi có chủ đích mà hàm ném ra, để so mã lỗi. */
async function failure(run: Promise<unknown>) {
  try {
    await run;
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
  throw new Error("Hàm không báo lỗi");
}

describe("mã QR chuyển khoản VietQR", () => {
  it("CRC-16/CCITT-FALSE đúng chuẩn", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
  it("chuỗi có đủ ngân hàng, số tài khoản, số tiền, nội dung và mã kiểm ở cuối", () => {
    const payload = vietQrPayload({ bin: "970436", account: "0123456789", amount: 49000, content: "AI 7Q2K" });
    expect(payload.startsWith("000201010212")).toBe(true);
    expect(payload).toContain("38540010A00000072701240006970436011001234567890208QRIBFTTA");
    expect(payload).toContain("5303704540549000");
    expect(payload).toContain("5802VN62110807AI 7Q2K6304");
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)));
  });
  it("tên chủ tài khoản in hoa không dấu, số tài khoản bỏ khoảng trắng, ngân hàng phải có trong danh sách", () => {
    expect(holderName(" Nguyễn  Văn Đức ")).toBe("NGUYEN VAN DUC");
    expect(bankSchema.parse({ bin: "970436", account: "0123 456 789", holder: "trần thị bé" })).toEqual({ bin: "970436", account: "0123456789", holder: "TRAN THI BE" });
    expect(bankSchema.safeParse({ ...BANK, bin: "123456" }).success).toBe(false);
    expect(bankSchema.safeParse({ ...BANK, account: "12" }).success).toBe(false);
  });
  it("mã đơn là AI kèm bốn ký tự không dễ nhầm", () => {
    for (let i = 0; i < 50; i++) expect(newCode()).toMatch(/^AI [2-9A-HJKMNP-Z]{4}$/);
  });
});

describe("tính lượt AI", () => {
  it("cộng lượt miễn phí còn lại với lượt gói, làm mới ngày 1 tháng sau", () => {
    const pack = { id: 1, name: "Gói Vừa", gift: false, credits: 300, remaining: 240, expiresAt: "2027-01-24T00:00:00.000Z" };
    const credit = summarize({ month: "2026-12", unlimited: false, freeQuota: 30, usage: { freeUsed: 12, voice: 8, receipt: 3, assistant: 1 }, packs: [pack] });
    expect(credit).toMatchObject({ resetOn: "2027-01-01", freeLeft: 18, paidLeft: 240, left: 258 });
    expect(summarize({ month: "2026-12", unlimited: false, freeQuota: 30, usage: { freeUsed: 31, voice: 31, receipt: 0, assistant: 0 }, packs: [] }).freeLeft).toBe(0);
    expect(usageText(credit.usage)).toBe("Nói 8 · Hóa đơn 3 · Trợ lý 1");
    expect(shortDate("2027-01-01")).toBe("1/1/2027");
    expect(perCredit(19000, 100)).toBe("190đ/lượt");
    expect(perCredit(49000, 300)).toBe("≈163đ/lượt");
  });
});

describe("gói AI với DB", () => {
  let planId: number;
  let admin: number;
  const plans: number[] = [];

  beforeAll(async () => {
    await db.appSetting.deleteMany({ where: { key: { in: SETTING_KEYS } } });
    admin = (await newUser("admin")).id;
    await createPlan({ name: "Gói Thử Vừa", credits: 300, price: 49000, days: 30, isActive: true });
    await createPlan({ name: "Gói Thử Ẩn", credits: 20, price: 5000, days: 7, isActive: false });
    const rows = await db.aiPlan.findMany({ where: { name: { startsWith: "Gói Thử" } } });
    plans.push(...rows.map((r) => r.id));
    planId = rows.find((r) => r.isActive)!.id;
  });
  afterAll(async () => {
    await db.appSetting.deleteMany({ where: { key: { in: SETTING_KEYS } } });
    await db.aiOrder.deleteMany({ where: { planId: { in: plans } } });
    await db.aiPlan.deleteMany({ where: { id: { in: plans } } });
  });

  it("chưa đặt gì thì mỗi người 30 lượt miễn phí; admin đổi mức chung thì áp ngay", async () => {
    const user = await newUser();
    expect((await creditOf(user)).freeQuota).toBe(DEFAULT_FREE);
    await saveFreeDefault(admin, 5);
    expect((await creditOf(user)).freeQuota).toBe(5);
    await db.appSetting.deleteMany({ where: { key: "ai_free_monthly" } });
  });

  it("trừ lượt miễn phí trước, hết thì trừ gói sắp hết hạn trước, gói hết hạn không dùng được", async () => {
    const user = await newUser();
    await setAccountAi(user.id, { mode: "custom", credits: 1 });
    const now = Date.now();
    const pack = (name: string, remaining: number, inDays: number) =>
      db.aiOrder.create({ data: { userId: user.id, gift: true, name, credits: remaining, days: 30, status: "paid", remaining, expiresAt: new Date(now + inDays * DAY) } });
    const later = await pack("Gói sau", 5, 20);
    const sooner = await pack("Gói trước", 1, 2);
    const expired = await pack("Gói hết hạn", 9, -1);
    expect((await creditOf(user)).left).toBe(1 + 5 + 1);

    const run = vi.fn(async () => "ok");
    expect(await withCredit(user, "voice", run)).toBe("ok");
    expect((await creditOf(user)).freeLeft).toBe(0);
    await withCredit(user, "receipt", run);
    await withCredit(user, "assistant", run);
    const rows = await db.aiOrder.findMany({ where: { id: { in: [later.id, sooner.id, expired.id] } } });
    expect(rows.find((r) => r.id === sooner.id)!.remaining).toBe(0);
    expect(rows.find((r) => r.id === later.id)!.remaining).toBe(4);
    expect(rows.find((r) => r.id === expired.id)!.remaining).toBe(9);
    const usage = await db.aiUsage.findFirstOrThrow({ where: { userId: user.id } });
    expect(usage).toMatchObject({ freeUsed: 1, paidUsed: 2, voice: 1, receipt: 1, assistant: 1 });
  });

  it("hết lượt thì chặn trước khi gọi AI; AI lỗi thì không trừ", async () => {
    const user = await newUser();
    await setAccountAi(user.id, { mode: "custom", credits: 1 });
    await expect(withCredit(user, "voice", async () => { throw new AppError(422, "đọc không ra"); })).rejects.toThrow("đọc không ra");
    expect((await creditOf(user)).freeLeft).toBe(1);
    await withCredit(user, "voice", async () => "ok");
    const run = vi.fn(async () => "ok");
    const error = await failure(withCredit(user, "voice", run));
    expect(error.status).toBe(OUT_OF_CREDIT);
    expect(error.message).toContain("hết 1 lượt AI miễn phí");
    expect(run).not.toHaveBeenCalled();
    expect((await creditBrief(user)).out).toBe(true);
  });

  it("không giới hạn: vẫn đếm theo việc, không trừ, không chặn", async () => {
    const user = await newUser();
    await setAccountAi(user.id, { mode: "custom", credits: 0 });
    await setAccountAi(user.id, { mode: "unlimited" });
    for (let i = 0; i < 3; i++) await withCredit(user, "assistant", async () => "ok");
    const credit = await creditOf(user);
    expect(credit).toMatchObject({ unlimited: true, freeUsed: 0, usage: { assistant: 3 } });
    expect((await accountAi(user.id)).mode).toBe("unlimited");
    await setAccountAi(user.id, { mode: "default" });
    expect(await accountAi(user.id)).toMatchObject({ mode: "default", custom: null, credit: { freeQuota: DEFAULT_FREE } });
  });

  it("mua gói: chưa có tài khoản nhận tiền thì chưa mua được; gói ẩn không mua được", async () => {
    const user = await newUser();
    expect((await failure(startOrder(user, planId))).status).toBe(400);
    await savePayBank(admin, BANK);
    expect((await failure(startOrder(user, plans.find((id) => id !== planId)!))).message).toContain("ngừng bán");
    expect((await myAiPlan(user)).canBuy).toBe(true);
  });

  it("mua, báo đã chuyển, admin xác nhận thì cộng lượt và hạn dùng tính từ lúc xác nhận", async () => {
    await savePayBank(admin, BANK);
    const user = await newUser();
    const first = await startOrder(user, planId);
    expect(first.order).toMatchObject({ status: "open", credits: 300, price: 49000 });
    expect(first.order.code).toMatch(/^AI /);
    expect(first.qr.startsWith("data:image/png;base64,")).toBe(true);
    expect(first.bank).toMatchObject({ name: "Vietcombank", account: "0123456789" });
    // Bấm lại đúng gói thì dùng lại đơn cũ, cùng mã chuyển khoản.
    expect((await startOrder(user, planId)).order.code).toBe(first.order.code);
    // Đơn chỉ mở mã QR thì chưa hiện trong lịch sử.
    expect((await myAiPlan(user)).history).toHaveLength(0);

    expect((await markSent(user, first.order.id)).status).toBe("pending");
    expect((await markSent(user, first.order.id)).status).toBe("pending");
    expect((await creditBrief(user)).pending).toEqual({ name: "Gói Thử Vừa", credits: 300 });
    expect((await adminAiOverview()).pending.some((o) => o.id === first.order.id && o.user.id === user.id)).toBe(true);

    const before = Date.now();
    await decideOrder(admin, first.order.id, { action: "confirm" });
    expect((await failure(decideOrder(admin, first.order.id, { action: "confirm" }))).status).toBe(409);
    const order = await db.aiOrder.findUniqueOrThrow({ where: { id: first.order.id } });
    expect(order).toMatchObject({ status: "paid", remaining: 300, decidedById: admin });
    expect(order.expiresAt!.getTime()).toBeGreaterThanOrEqual(before + 30 * DAY - 1000);
    const credit = await creditOf(user);
    expect(credit.paidLeft).toBe(300);
    expect(credit.left).toBe(DEFAULT_FREE + 300);
    expect((await creditBrief(user)).news[0]).toMatchObject({ id: order.id, status: "paid" });
    expect((await myAiPlan(user)).history[0]).toMatchObject({ id: order.id, status: "paid" });
    // Đơn đã cộng thì không hủy được, gói đã có người mua thì không xóa được.
    expect((await failure(cancelOrder(user, order.id))).status).toBe(409);
    expect((await failure(deletePlan(planId))).message).toContain("Tắt Đang bán");
  });

  it("từ chối kèm lý do; người dùng tự hủy thì admin không xác nhận được nữa", async () => {
    await savePayBank(admin, BANK);
    const user = await newUser();
    const a = await startOrder(user, planId);
    await markSent(user, a.order.id);
    await decideOrder(admin, a.order.id, { action: "reject", reason: "Chưa thấy tiền vào" });
    expect(await db.aiOrder.findUniqueOrThrow({ where: { id: a.order.id } })).toMatchObject({ status: "rejected", note: "Chưa thấy tiền vào", remaining: 0 });

    const b = await startOrder(user, planId);
    expect(b.order.id).not.toBe(a.order.id);
    await cancelOrder(user, b.order.id);
    expect((await failure(decideOrder(admin, b.order.id, { action: "confirm" }))).message).toContain("đã hủy");
    // Người khác không mở được đơn của mình.
    const other = await newUser();
    expect((await failure(markSent(other, b.order.id))).status).toBe(404);
  });

  it("admin tặng lượt: không tính tiền, cộng ngay", async () => {
    const user = await newUser();
    await giftCredits(admin, user.id, { credits: 50, days: 30, note: "Cảm ơn bạn góp ý" });
    expect((await creditOf(user)).paidLeft).toBe(50);
    const ai = await accountAi(user.id);
    expect(ai.orders[0]).toMatchObject({ gift: true, name: "Admin tặng", price: 0, note: "Cảm ơn bạn góp ý" });
    expect((await failure(giftCredits(admin, admin, { credits: 5, days: 1, note: "" }))).status).toBe(404);
  });
});

describe("hai lệnh mua cùng lúc", () => {
  let planId: number;
  beforeAll(async () => {
    const admin = await newUser("admin");
    await savePayBank(admin.id, BANK);
    planId = (await db.aiPlan.create({ data: { name: "Gói Thử Song Song", credits: 10, price: 5000, days: 7 } })).id;
  });
  afterAll(async () => {
    await db.aiOrder.deleteMany({ where: { planId } });
    await db.aiPlan.deleteMany({ where: { id: planId } });
    await db.appSetting.deleteMany({ where: { key: { in: SETTING_KEYS } } });
  });

  it("chỉ còn một đơn, cùng một mã chuyển khoản", async () => {
    const user = await newUser();
    const [a, b] = await Promise.all([startOrder(user, planId), startOrder(user, planId)]);
    expect(a.order.id).toBe(b.order.id);
    expect(await db.aiOrder.count({ where: { userId: user.id, planId } })).toBe(1);
  });
});
