import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { isYearly, perCredit, planTitle, shortDate, usageText, yearlySaving } from "@/lib/ai-plans";
import { canUse, isHigherTier, planOf, renewedUntil, TIER_AI, upgradePrice } from "@/lib/plans";
import { register } from "@/server/auth/service";
import { db } from "@/server/db";
import { AppError } from "@/server/http/errors";
import { accountAi, adminAiOverview, createPlan, deletePlan, setAccountAi } from "@/server/modules/ai-plans/admin";
import { NEEDS_PRO } from "@/server/modules/ai-plans/access";
import { creditBrief, creditOf, OUT_OF_CREDIT, summarize, withCredit } from "@/server/modules/ai-plans/credit";
import { cancelOrder, decideOrder, giftAccount, markSent, myAiPlan, newCode, startOrder, startUpgrade } from "@/server/modules/ai-plans/orders";
import { bankSchema, holderName } from "@/server/modules/ai-plans/schema";
import { toPublicTiers } from "@/server/modules/ai-plans/pricing";
import { pricingShowsTiers, savePayBank, savePricingShowsTiers } from "@/server/modules/ai-plans/settings";
import { crc16, vietQrPayload } from "@/server/modules/ai-plans/vietqr";
import { chat } from "@/server/modules/assistant/service";
import { saveSmartSchema } from "@/server/modules/smart-entry/schema";
import { readReceipt, saveSmart } from "@/server/modules/smart-entry/service";
import { newLedger, newUser, signUp, TEST_AI } from "./helpers";

const SETTING_KEYS = ["ai_pay_bank"];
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
  it("gói từ 365 ngày là gói năm, tên đơn kèm kỳ hạn, gói năm so với 12 tháng cùng tên", () => {
    expect([isYearly(30), isYearly(365), isYearly(400)]).toEqual([false, true, true]);
    expect([planTitle("Pro", 30), planTitle("Pro", 365), planTitle("Pro", 90)]).toEqual(["Pro tháng", "Pro năm", "Pro"]);
    expect([planTitle("Gói Năm", 365), planTitle("Gói 1 tháng", 30), planTitle("Gói Tuần", 7)]).toEqual(["Gói Năm", "Gói 1 tháng", "Gói Tuần"]);
    const plans = [{ name: "Pro", price: 69000, days: 30 }, { name: "Plus", price: 30000, days: 30 }];
    expect(yearlySaving({ name: "pro ", price: 690000 }, plans)).toEqual({ amount: 138000, percent: 17 });
    expect(yearlySaving({ name: "Max", price: 1790000 }, plans)).toBeNull();
    expect(yearlySaving({ name: "Plus", price: 400000 }, plans)).toBeNull();
  });
});

describe("gói thành viên", () => {
  const now = new Date("2027-01-10T00:00:00Z");
  const at = (days: number) => new Date(now.getTime() + days * DAY);
  it("còn hạn mới là đang dùng; tính năng Pro chỉ gói Pro và Max có", () => {
    const pro = planOf({ planTier: "pro", planUntil: at(1), planTrial: false }, now);
    const plus = planOf({ planTier: "plus", planUntil: at(1), planTrial: false }, now);
    const ended = planOf({ planTier: "max", planUntil: at(-1), planTrial: false }, now);
    expect([pro.active, plus.active, ended.active]).toEqual([true, true, false]);
    expect([canUse(pro, "receipt"), canUse(plus, "receipt"), canUse(plus, "assistant"), canUse(ended, "assistant")]).toEqual([true, false, false, false]);
    expect(planOf({ planTier: null, planUntil: null, planTrial: false }, now).active).toBe(false);
  });
  it("gia hạn cùng gói thì nối tiếp; đổi gói đã trả tiền thì quy ngày còn lại theo giá; dùng thử hay hết hạn thì tính từ bây giờ", () => {
    const pro10 = { planTier: "pro" as const, planUntil: at(10), planTrial: false };
    expect(renewedUntil(pro10, { tier: "pro", days: 30 }, 1, now)).toEqual(at(40));
    // Lên Max (đắt gấp đôi một ngày): 10 ngày Pro còn 5 ngày Max.
    expect(renewedUntil(pro10, { tier: "max", days: 30 }, 0.5, now)).toEqual(at(35));
    expect(renewedUntil({ ...pro10, planTrial: true }, { tier: "pro", days: 30 }, 1, now)).toEqual(at(40));
    expect(renewedUntil({ ...pro10, planTrial: true }, { tier: "plus", days: 30 }, 2, now)).toEqual(at(30));
    expect(renewedUntil({ ...pro10, planUntil: at(-3) }, { tier: "max", days: 365 }, 0.5, now)).toEqual(at(365));
  });
  it("nâng cấp: chỉ lên hạng cao hơn, trả chênh lệch giá ngày nhân số ngày còn lại, làm tròn lên nghìn", () => {
    expect([isHigherTier("pro", "plus"), isHigherTier("max", "pro"), isHigherTier("plus", "pro"), isHigherTier("pro", "pro")]).toEqual([true, true, false, false]);
    const plus = { price: 70000, days: 30 }, pro = { price: 129000, days: 30 }, max = { price: 249000, days: 30 };
    // (129.000 - 70.000) / 30 * 20 = 39.333đ, làm tròn lên 40.000đ.
    expect(upgradePrice(plus, pro, 20)).toBe(40000);
    expect(upgradePrice(pro, max, 30)).toBe(120000);
    expect(upgradePrice(plus, pro, 0)).toBeNull();
    expect(upgradePrice(pro, plus, 10)).toBeNull();
    // Còn ít ngày thì vẫn ít nhất 1.000đ, vì mã QR cần số tiền.
    expect(upgradePrice({ price: 30000, days: 30 }, { price: 30300, days: 30 }, 1)).toBe(1000);
  });
  it("bảng giá công khai gom các gói đang bán theo hạng: giá tháng, giá năm, lượt AI của gói tháng; hạng không có gói thì bỏ", () => {
    const tiers = toPublicTiers([
      { tier: "plus", days: 30, price: 79000, credits: 100 },
      { tier: "plus", days: 365, price: 840000, credits: 100 },
      { tier: "max", days: 365, price: 2988000, credits: 450 },
      { tier: null, days: 30, price: 30000, credits: 100 },
      { tier: "pro", days: 7, price: 5000, credits: 20 },
    ]);
    expect(tiers).toEqual([
      { tier: "plus", month: 79000, year: 840000, credits: 100, photos: 5 },
      { tier: "max", month: null, year: 2988000, credits: 450, photos: 20 },
    ]);
  });
});

describe("gói với DB", () => {
  let planId: number;
  let admin: number;
  const plans: number[] = [];

  beforeAll(async () => {
    await db.appSetting.deleteMany({ where: { key: { in: SETTING_KEYS } } });
    admin = (await newUser("admin")).id;
    await createPlan({ name: "Gói Thử Vừa", tier: "pro", credits: 300, price: 49000, days: 30, isActive: true });
    await createPlan({ name: "Gói Thử Ẩn", tier: "pro", credits: 20, price: 5000, days: 7, isActive: false });
    await db.aiPlan.create({ data: { name: "Gói Thử Lượt Cũ", credits: 100, price: 30000, days: 30, isActive: true } });
    const rows = await db.aiPlan.findMany({ where: { name: { startsWith: "Gói Thử" } } });
    plans.push(...rows.map((r) => r.id));
    planId = rows.find((r) => r.name === "Gói Thử Vừa")!.id;
  });
  afterAll(async () => {
    await db.appSetting.deleteMany({ where: { key: { in: SETTING_KEYS } } });
    await db.appSetting.deleteMany({ where: { key: "pricing_show_tiers" } });
    await db.aiOrder.deleteMany({ where: { planId: { in: plans } } });
    await db.aiPlan.deleteMany({ where: { id: { in: plans } } });
  });

  it("lượt AI theo gói: còn hạn thì theo gói, hết hạn thì 0, admin đặt riêng thì theo số riêng", async () => {
    const user = await newUser();
    expect((await creditOf(user)).freeQuota).toBe(TEST_AI);
    const ended = await newUser("user", { tier: "max", days: -1 });
    expect((await creditOf(ended)).freeQuota).toBe(0);
    await setAccountAi(ended.id, { mode: "custom", credits: 7 });
    expect((await creditOf(ended)).freeQuota).toBe(7);
  });

  it("công tắc phần gói trên trang Bảng giá: chưa đặt là hiện, admin tắt rồi bật lại được", async () => {
    await db.appSetting.deleteMany({ where: { key: "pricing_show_tiers" } });
    expect(await pricingShowsTiers()).toBe(true);
    await savePricingShowsTiers(admin, false);
    expect(await pricingShowsTiers()).toBe(false);
    expect((await adminAiOverview()).showPricingTiers).toBe(false);
    await savePricingShowsTiers(admin, true);
    expect(await pricingShowsTiers()).toBe(true);
  });

  it("người mới đăng ký không có dùng thử: chưa có gói, chưa có lượt AI", async () => {
    const owner = await register(signUp({ name: "Người mới", email: `${crypto.randomUUID()}@test.local` }));
    const row = await db.user.findUniqueOrThrow({ where: { id: owner.id } });
    try {
      expect(row).toMatchObject({ planTier: null, planUntil: null, planTrial: false, planAiMonthly: 0 });
      const plan = planOf(row);
      expect(plan.active).toBe(false);
      expect((await creditOf({ id: owner.id, timezone: row.timezone })).freeQuota).toBe(0);
    } finally {
      await db.wallet.deleteMany({ where: { userId: owner.id } });
      await db.user.delete({ where: { id: owner.id } });
    }
  });

  it("trừ lượt của gói trước, hết thì trừ lượt lẻ sắp hết hạn trước, lượt lẻ hết hạn không dùng được", async () => {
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
    expect(error.message).toContain("hết 1 lượt AI");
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
    expect(await accountAi(user.id)).toMatchObject({ mode: "default", custom: null, planAi: TEST_AI, plan: { tier: "pro", active: true }, credit: { freeQuota: TEST_AI } });
  });

  it("gói Plus chưa có đọc hóa đơn, chia tiền, Trợ lý: chặn trước khi gọi AI hay ghi gì", async () => {
    const { user, bank, food } = await newLedger();
    const plus = { ...user, plan: { ...user.plan, tier: "plus" as const } };
    expect((await failure(readReceipt(plus, new Blob(["x"], { type: "image/jpeg" })))).status).toBe(NEEDS_PRO);
    expect((await failure(chat(plus, [{ role: "user", text: "Tháng này tiêu gì?" }]))).message).toContain("gói Pro và Max");
    const split = saveSmartSchema.parse({
      source: "ocr",
      transactions: [{ type: "expense", amount: 10_000, date: "2026-12-24", note: "", walletId: bank, categoryId: food }],
      split: { walletId: bank, date: "2026-12-24", people: [{ person: "Nam", amount: 5_000, note: "" }] },
    });
    expect((await failure(saveSmart(plus, split, null))).status).toBe(NEEDS_PRO);
    expect(await db.transaction.count({ where: { userId: user.id } })).toBe(0);
    expect((await saveSmart(plus, { ...split, split: undefined }, null)).count).toBe(1);
    expect((await db.aiUsage.findFirst({ where: { userId: user.id } }))?.receipt ?? 0).toBe(0);
  });

  it("mua gói: chưa có tài khoản nhận tiền thì chưa mua được; gói ẩn hay gói lượt cũ không mua được", async () => {
    const user = await newUser();
    expect((await failure(startOrder(user, planId))).status).toBe(400);
    await savePayBank(admin, BANK);
    const hidden = (await db.aiPlan.findFirstOrThrow({ where: { name: "Gói Thử Ẩn" } })).id;
    const legacy = (await db.aiPlan.findFirstOrThrow({ where: { name: "Gói Thử Lượt Cũ" } })).id;
    expect((await failure(startOrder(user, hidden))).message).toContain("ngừng bán");
    expect((await failure(startOrder(user, legacy))).message).toContain("ngừng bán");
    const mine = await myAiPlan(user);
    expect(mine.canBuy).toBe(true);
    expect(mine.plan).toMatchObject({ tier: "pro", active: true });
    expect(mine.plans.every((p) => p.tier !== null && p.isActive)).toBe(true);
  });

  it("mua, báo đã chuyển, admin xác nhận thì bật gói nối tiếp hạn cũ và đổi lượt AI theo gói mới", async () => {
    await savePayBank(admin, BANK);
    const user = await newUser("user", { tier: "pro", days: 5 });
    const oldUntil = (await db.user.findUniqueOrThrow({ where: { id: user.id } })).planUntil!.getTime();
    const first = await startOrder(user, planId);
    expect(first.order).toMatchObject({ status: "open", tier: "pro", name: "Gói Thử Vừa tháng", credits: 300, price: 49000 });
    expect(first.order.code).toMatch(/^AI /);
    expect(first.qr.startsWith("data:image/png;base64,")).toBe(true);
    expect(first.bank).toMatchObject({ name: "Vietcombank", account: "0123456789" });
    // Bấm lại đúng gói thì dùng lại đơn cũ, cùng mã chuyển khoản.
    expect((await startOrder(user, planId)).order.code).toBe(first.order.code);
    // Đơn chỉ mở mã QR thì chưa hiện trong lịch sử.
    expect((await myAiPlan(user)).history).toHaveLength(0);

    expect((await markSent(user, first.order.id)).status).toBe("pending");
    expect((await markSent(user, first.order.id)).status).toBe("pending");
    expect((await creditBrief(user)).pending).toEqual({ name: "Gói Thử Vừa tháng", credits: 300 });
    expect((await adminAiOverview()).pending.some((o) => o.id === first.order.id && o.user.id === user.id)).toBe(true);

    await decideOrder(admin, first.order.id, { action: "confirm" });
    expect((await failure(decideOrder(admin, first.order.id, { action: "confirm" }))).status).toBe(409);
    const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row).toMatchObject({ planTier: "pro", planTrial: false, planAiMonthly: 300 });
    expect(row.planUntil!.getTime()).toBe(oldUntil + 30 * DAY);
    const order = await db.aiOrder.findUniqueOrThrow({ where: { id: first.order.id } });
    expect(order).toMatchObject({ status: "paid", tier: "pro", remaining: 0, decidedById: admin });
    expect(order.expiresAt).toEqual(row.planUntil);
    const credit = await creditOf(user);
    expect(credit).toMatchObject({ freeQuota: 300, paidLeft: 0 });
    expect((await creditBrief(user)).news[0]).toMatchObject({ id: order.id, status: "paid", tier: "pro" });
    expect((await myAiPlan(user)).history[0]).toMatchObject({ id: order.id, status: "paid" });
    // Đơn đã bật thì không hủy được, gói đã có người mua thì không xóa được.
    expect((await failure(cancelOrder(user, order.id))).status).toBe(409);
    expect((await failure(deletePlan(planId))).message).toContain("Tắt Đang bán");
  });

  it("đang dùng thử mà mua gói khác hạng thì tính từ lúc xác nhận; đã hết hạn cũng vậy", async () => {
    await savePayBank(admin, BANK);
    const trial = await newUser("user", { tier: "max", days: 6, trial: true });
    const order = await startOrder(trial, planId);
    await markSent(trial, order.order.id);
    const before = Date.now();
    await decideOrder(admin, order.order.id, { action: "confirm" });
    const row = await db.user.findUniqueOrThrow({ where: { id: trial.id } });
    expect(row).toMatchObject({ planTier: "pro", planTrial: false });
    expect(row.planUntil!.getTime()).toBeGreaterThanOrEqual(before + 30 * DAY - 1000);
    expect(row.planUntil!.getTime()).toBeLessThanOrEqual(Date.now() + 30 * DAY);
  });

  it("gói hết hạn vẫn mua được để gia hạn", async () => {
    await savePayBank(admin, BANK);
    const ended = await newUser("user", { tier: "pro", days: -2 });
    expect(ended.plan.active).toBe(false);
    const order = await startOrder(ended, planId);
    expect((await markSent(ended, order.order.id)).status).toBe("pending");
    await decideOrder(admin, order.order.id, { action: "confirm" });
    const row = await db.user.findUniqueOrThrow({ where: { id: ended.id } });
    expect(planOf(row).active).toBe(true);
  });

  it("từ chối kèm lý do; người dùng tự hủy thì admin không xác nhận được nữa", async () => {
    await savePayBank(admin, BANK);
    const user = await newUser();
    const a = await startOrder(user, planId);
    await markSent(user, a.order.id);
    await decideOrder(admin, a.order.id, { action: "reject", reason: "Chưa thấy tiền vào" });
    expect(await db.aiOrder.findUniqueOrThrow({ where: { id: a.order.id } })).toMatchObject({ status: "rejected", note: "Chưa thấy tiền vào", remaining: 0 });
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).planAiMonthly).toBe(TEST_AI);

    const b = await startOrder(user, planId);
    expect(b.order.id).not.toBe(a.order.id);
    await cancelOrder(user, b.order.id);
    expect((await failure(decideOrder(admin, b.order.id, { action: "confirm" }))).message).toContain("đã hủy");
    // Người khác không mở được đơn của mình.
    const other = await newUser();
    expect((await failure(markSent(other, b.order.id))).status).toBe(404);
  });

  it("admin tặng lượt AI lẻ: không tính tiền, cộng ngay", async () => {
    const user = await newUser();
    await giftAccount(admin, user.id, { kind: "credits", credits: 50, days: 30, note: "Cảm ơn bạn góp ý" });
    expect((await creditOf(user)).paidLeft).toBe(50);
    const ai = await accountAi(user.id);
    expect(ai.orders[0]).toMatchObject({ gift: true, name: "Admin tặng", tier: null, price: 0, note: "Cảm ơn bạn góp ý" });
    expect((await failure(giftAccount(admin, admin, { kind: "credits", credits: 5, days: 1, note: "" }))).status).toBe(404);
  });

  it("admin tặng gói: bật ngay cho người đã hết hạn, lượt AI theo gói tháng cùng hạng đang bán", async () => {
    const ended = await newUser("user", { tier: "plus", days: -1 });
    const before = Date.now();
    await giftAccount(admin, ended.id, { kind: "plan", tier: "pro", days: 10, note: "" });
    const row = await db.user.findUniqueOrThrow({ where: { id: ended.id } });
    expect(row).toMatchObject({ planTier: "pro", planTrial: false, planAiMonthly: 300 });
    expect(row.planUntil!.getTime()).toBeGreaterThanOrEqual(before + 10 * DAY - 1000);
    const ai = await accountAi(ended.id);
    expect(ai.plan).toMatchObject({ tier: "pro", active: true });
    expect(ai.orders[0]).toMatchObject({ gift: true, tier: "pro", name: "Gói Pro", price: 0, days: 10, remaining: 0 });
    // Hạng chưa có gói đang bán thì lấy lượt AI mặc định của hạng đó.
    await giftAccount(admin, ended.id, { kind: "plan", tier: "max", days: 3, note: "" });
    expect((await db.user.findUniqueOrThrow({ where: { id: ended.id } })).planAiMonthly).toBe(TIER_AI.max);
  });

  it("nâng cấp giữa chừng: trả phần chênh lệch cho ngày còn lại, admin xác nhận thì đổi hạng, giữ nguyên hạn", async () => {
    await savePayBank(admin, BANK);
    const plus = await db.aiPlan.create({ data: { name: "Gói Thử Plus", tier: "plus", credits: 100, price: 30000, days: 30, isActive: true } });
    try {
      const user = await newUser("user", { tier: "plus", days: 20 });
      const oldUntil = (await db.user.findUniqueOrThrow({ where: { id: user.id } })).planUntil!;
      // (49.000 - 30.000) / 30 * 20 = 12.667đ, làm tròn lên 13.000đ. Chưa có gói Max đang bán nên chỉ báo giá lên Pro.
      expect((await myAiPlan(user)).upgrades).toEqual([{ tier: "pro", price: 13000, daysLeft: 20, until: user.plan.until, credits: 300 }]);
      const first = await startUpgrade(user, "pro");
      expect(first.order).toMatchObject({ upgrade: true, tier: "pro", days: 0, price: 13000, credits: 300, name: "Nâng cấp lên Pro", status: "open" });
      expect(first.order.expiresAt).toBe(user.plan.until);
      // Bấm lại thì dùng lại đơn cũ; mua gói Pro thường thì là đơn khác, không lẫn với đơn nâng cấp.
      expect((await startUpgrade(user, "pro")).order.code).toBe(first.order.code);
      const buy = await startOrder(user, planId);
      expect(buy.order.code).not.toBe(first.order.code);
      expect(buy.order.upgrade).toBe(false);
      await cancelOrder(user, buy.order.id);
      // Không nâng ngang hay xuống; gói hết hạn hay chưa có gói thì không nâng được, phải mua gói.
      expect((await failure(startUpgrade(user, "plus"))).status).toBe(400);
      expect((await failure(startUpgrade(await newUser("user", { tier: "plus", days: -1 }), "pro"))).status).toBe(400);
      expect((await failure(startUpgrade(await newUser("user", null), "pro"))).status).toBe(400);

      await markSent(user, first.order.id);
      await decideOrder(admin, first.order.id, { action: "confirm" });
      const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
      expect(row).toMatchObject({ planTier: "pro", planAiMonthly: 300 });
      expect(row.planUntil).toEqual(oldUntil);
      expect((await db.aiOrder.findUniqueOrThrow({ where: { id: first.order.id } })).expiresAt).toEqual(oldUntil);
      expect((await creditOf(user)).freeQuota).toBe(300);
      expect((await myAiPlan({ ...user, plan: planOf(row) })).history[0]).toMatchObject({ id: first.order.id, upgrade: true, status: "paid" });

      // Đang chờ admin mà người đó đã được lên hạng ngang hay cao hơn thì không xác nhận được, admin từ chối.
      const other = await newUser("user", { tier: "plus", days: 10 });
      const pending = await startUpgrade(other, "pro");
      await markSent(other, pending.order.id);
      await giftAccount(admin, other.id, { kind: "plan", tier: "max", days: 5, note: "" });
      expect((await failure(decideOrder(admin, pending.order.id, { action: "confirm" }))).status).toBe(409);
      expect((await db.aiOrder.findUniqueOrThrow({ where: { id: pending.order.id } })).status).toBe("pending");
    } finally {
      await db.aiPlan.delete({ where: { id: plus.id } });
    }
  });

  it("trang admin đếm người theo gói và người đã hết hạn", async () => {
    await newUser("user", { tier: "max", days: 3 });
    await newUser("user", { tier: "plus", days: -3 });
    const { members } = await adminAiOverview();
    expect(members.max).toBeGreaterThanOrEqual(1);
    expect(members.expired).toBeGreaterThanOrEqual(1);
  });
});

describe("hai lệnh mua cùng lúc", () => {
  let planId: number;
  beforeAll(async () => {
    const admin = await newUser("admin");
    await savePayBank(admin.id, BANK);
    planId = (await db.aiPlan.create({ data: { name: "Gói Thử Song Song", tier: "plus", credits: 10, price: 5000, days: 7 } })).id;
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
