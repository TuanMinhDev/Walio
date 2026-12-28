import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { addDays, monthOf, todayIn, toDbDate } from "@/lib/dates";
import { isPushEndpoint, kindsFor, parseOff } from "@/lib/push";
import type { BudgetMonth } from "@/lib/types";
import { db } from "@/server/db";
import { decideOrder, giftAccount, markSent } from "@/server/modules/ai-plans/orders";
import { saveBudgetMonth } from "@/server/modules/budgets/service";
import { budgetAlerts } from "@/server/modules/push/budget-alert";
import { dailyFromCron, runDailyPush } from "@/server/modules/push/daily";
import { forgetDevice, pushStatus, removeDevice, saveDevice, savePushPrefs } from "@/server/modules/push/devices";
import { flushPush, pushTo, setPushTransport } from "@/server/modules/push/send";
import { forgetVapid, vapidKeys } from "@/server/modules/push/vapid";
import { newLedger, newUser, TZ } from "./helpers";

type Sent = { endpoint: string; title: string; body: string; url: string; tag: string };
let sent: Sent[] = [];
let failWith: Record<string, number> = {};

const endpoint = () => `https://fcm.googleapis.com/fcm/send/test-${randomUUID()}`;
const device = (label = "Android") => ({ endpoint: endpoint(), keys: { p256dh: "p256dh-test", auth: "auth-test" }, label });
const titles = (to: string) => sent.filter((s) => s.endpoint === to).map((s) => s.title);

beforeAll(() => {
  setPushTransport(async (subscription, payload) => {
    const status = failWith[subscription.endpoint];
    if (status) throw Object.assign(new Error(`status ${status}`), { statusCode: status });
    sent.push({ endpoint: subscription.endpoint, ...JSON.parse(payload) });
    return { statusCode: 201 };
  });
});
afterAll(() => setPushTransport(null));
beforeEach(() => {
  sent = [];
  failWith = {};
});

describe("loại thông báo và địa chỉ nhà mạng", () => {
  it("admin chỉ có đơn chờ xác nhận, người dùng có các loại còn lại; chữ lạ trong push_off bị bỏ", () => {
    expect(kindsFor("admin")).toEqual(["orders"]);
    expect(kindsFor("user")).toEqual(["daily", "budget", "debt", "plan"]);
    expect(parseOff("daily,la,plan,")).toEqual(["daily", "plan"]);
  });
  it("chỉ nhận địa chỉ https của nhà mạng thông báo", () => {
    expect(isPushEndpoint("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(isPushEndpoint("https://web.push.apple.com/QAbc")).toBe(true);
    expect(isPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/x")).toBe(true);
    expect(isPushEndpoint("https://wns2-sg2p.notify.windows.com/w/?token=x")).toBe(true);
    expect(isPushEndpoint("http://fcm.googleapis.com/fcm/send/abc")).toBe(false);
    expect(isPushEndpoint("https://fcm.googleapis.com.evil.example/x")).toBe(false);
    expect(isPushEndpoint("https://127.0.0.1/x")).toBe(false);
    expect(isPushEndpoint("không phải link")).toBe(false);
  });
});

describe("khóa VAPID", () => {
  it("tự tạo một lần, lần sau dùng lại; khóa riêng được mã hóa trong DB", async () => {
    forgetVapid();
    const first = await vapidKeys();
    forgetVapid();
    const again = await vapidKeys();
    expect(again).toEqual(first);
    const stored = await db.appSetting.findUnique({ where: { key: "push_vapid_private" } });
    expect(stored?.value).toMatch(/^v1\./);
    expect(stored?.value).not.toContain(first.privateKey);
  });
});

describe("máy đã bật và gửi thông báo", () => {
  it("bật lại cùng máy không thêm dòng; tài khoản khác bật trên cùng trình duyệt thì máy chuyển sang họ, tự đồng bộ thì không", async () => {
    const a = { id: (await newUser()).id, role: "user" as const };
    const b = { id: (await newUser()).id, role: "user" as const };
    const phone = device();
    await saveDevice(a, phone);
    await saveDevice(a, { ...phone, keys: { p256dh: "moi", auth: "moi" } });
    expect((await pushStatus(a)).devices).toHaveLength(1);
    await saveDevice(b, phone, true);
    expect((await pushStatus(b)).devices).toHaveLength(0);
    await saveDevice(b, phone);
    expect((await pushStatus(a)).devices).toHaveLength(0);
    expect((await pushStatus(b)).devices).toHaveLength(1);
    expect((await forgetDevice(b, phone.endpoint)).devices).toHaveLength(0);
  });

  it("gửi tới mọi máy, bỏ loại đã tắt, mỗi khóa chỉ gửi một lần, máy hỏng (410) bị xóa", async () => {
    const user = { id: (await newUser()).id, role: "user" as const };
    const phone = device("iPhone");
    const laptop = device("Máy tính");
    await saveDevice(user, phone);
    await saveDevice(user, laptop);
    const message = { title: "Nhắc", body: "Thử", url: "/tong-quan" };

    expect(await pushTo(user.id, "daily", message, "daily:thu")).toBe(2);
    expect(sent.map((s) => s.tag)).toEqual(["daily", "daily"]);
    expect(await pushTo(user.id, "daily", message, "daily:thu")).toBe(0);

    await savePushPrefs(user, ["daily", "orders"]);
    expect((await pushStatus(user)).kinds).toEqual([{ kind: "daily", on: false }, { kind: "budget", on: true }, { kind: "debt", on: true }, { kind: "plan", on: true }]);
    expect(await pushTo(user.id, "daily", message)).toBe(0);
    expect(await pushTo(user.id, "test", message)).toBe(2);

    failWith[laptop.endpoint] = 410;
    expect(await pushTo(user.id, "budget", message)).toBe(1);
    const left = (await pushStatus(user)).devices;
    expect(left.map((d) => d.label)).toEqual(["iPhone"]);
    expect(left[0].lastSentAt).not.toBeNull();
    await expect(removeDevice(user, left[0].id + 999_999)).rejects.toThrow();
  });
});

describe("cảnh báo ngân sách", () => {
  const budget = (spent: number, limit: number, item?: { spent: number; limit: number }): BudgetMonth => ({
    month: "2026-12", explicitTotal: limit, limit, spent, status: null, daysLeft: 3, daysPassed: 28, daysInMonth: 31,
    items: item ? [{ categoryId: 7, name: "Ăn uống", icon: "utensils", memberIds: [7], spent: item.spent, limit: item.limit, status: null }] : [],
  });

  it("từ 80% báo mức 80, vượt báo mức 100, mỗi chỗ một mức cao nhất; không ghi số tiền", () => {
    expect(budgetAlerts(budget(700_000, 1_000_000))).toEqual([]);
    const [total] = budgetAlerts(budget(860_000, 1_000_000));
    expect(total).toMatchObject({ key: "budget:2026-12:all:80", message: { title: "Ngân sách tháng 12 đã dùng 86%", url: "/ngan-sach" } });
    const both = budgetAlerts(budget(900_000, 1_000_000, { spent: 320_000, limit: 300_000 }));
    expect(both.map((a) => a.key)).toEqual(["budget:2026-12:all:80", "budget:2026-12:7:100"]);
    expect(both[1].message.title).toBe("Ăn uống đã vượt ngân sách tháng 12");
    expect(JSON.stringify(both)).not.toMatch(/\d{3}\.\d{3}/);
  });

  it("ghi khoản chi làm chạm mức thì báo một lần, ghi tiếp trong cùng mức thì thôi", async () => {
    const { user, spend, food } = await newLedger();
    const today = todayIn(TZ);
    await saveBudgetMonth(user.id, { month: monthOf(today), total: 1_000_000, items: [{ categoryId: food, limit: 500_000 }] });
    const phone = device();
    await saveDevice({ id: user.id, role: "user" }, phone);

    await spend(300_000, today);
    await flushPush();
    expect(titles(phone.endpoint)).toEqual([]);

    await spend(120_000, today);
    await flushPush();
    expect(titles(phone.endpoint)).toEqual([`Ăn đã dùng 84% ngân sách tháng ${Number(today.slice(5, 7))}`]);

    await spend(10_000, today);
    await flushPush();
    expect(titles(phone.endpoint)).toHaveLength(1);

    await spend(400_000, today);
    await flushPush();
    expect(titles(phone.endpoint).slice(1).sort()).toEqual([`Ngân sách tháng ${Number(today.slice(5, 7))} đã dùng 83%`, `Ăn đã vượt ngân sách tháng ${Number(today.slice(5, 7))}`].sort());
  });
});

describe("lịch tối", () => {
  it("nhắc người chưa ghi sổ hôm nay, nợ đến hạn ngày mai, gói sắp hết hạn; chạy lại không báo lặp", async () => {
    const now = new Date();
    const today = todayIn(TZ, now);
    const idle = await newLedger();
    const busy = await newLedger();
    await busy.spend(20_000, today);
    const idlePhone = device();
    const busyPhone = device();
    await saveDevice({ id: idle.user.id, role: "user" }, idlePhone);
    await saveDevice({ id: busy.user.id, role: "user" }, busyPhone);
    await db.debt.create({ data: { userId: idle.user.id, direction: "lent", person: "Lan", amount: 100_000n, startDate: toDbDate(today), dueDate: toDbDate(addDays(today, 1)) } });
    await db.debt.create({ data: { userId: idle.user.id, direction: "borrowed", person: "Hùng", amount: 50_000n, startDate: toDbDate(today), dueDate: toDbDate(addDays(today, 5)) } });
    await db.aiOrder.create({ data: { userId: busy.user.id, gift: true, name: "Admin tặng", credits: 10, days: 30, status: "paid", remaining: 7, expiresAt: new Date(now.getTime() + 48 * 3600_000) } });

    await runDailyPush(now);
    expect(titles(idlePhone.endpoint).sort()).toEqual(["Hôm nay bạn chưa ghi khoản nào", "Ngày mai Lan hẹn trả bạn"].sort());
    expect(titles(busyPhone.endpoint)).toEqual(["Lượt AI được tặng sắp hết hạn"]);

    sent = [];
    await runDailyPush(now);
    expect(titles(idlePhone.endpoint)).toEqual([]);
    expect(titles(busyPhone.endpoint)).toEqual([]);
  }, 60_000);

  it("gói còn 3 ngày và còn 1 ngày thì báo, mỗi mốc một lần; gói hết hạn thì không nhắc ghi sổ", async () => {
    const now = new Date();
    const phones = { pro: device(), trial: device(), expired: device(), far: device() };
    const plans = { pro: { tier: "pro", days: 2.5 }, trial: { tier: "pro", days: 1.5, trial: true }, expired: { tier: "plus", days: -1 }, far: { tier: "max", days: 10 } } as const;
    for (const name of ["pro", "trial", "expired", "far"] as const) {
      const user = await newUser("user", plans[name]);
      await savePushPrefs({ id: user.id, role: "user" }, name === "expired" ? [] : ["daily"]);
      await saveDevice({ id: user.id, role: "user" }, phones[name]);
    }
    const run = async (at: Date) => {
      sent = [];
      await runDailyPush(at);
      return Object.fromEntries(Object.entries(phones).map(([name, phone]) => [name, titles(phone.endpoint)]));
    };
    expect(await run(now)).toEqual({ pro: ["Gói Pro còn 3 ngày"], trial: ["Dùng thử Pro còn 2 ngày"], expired: [], far: [] });
    expect(await run(now)).toEqual({ pro: [], trial: [], expired: [], far: [] });
    expect(await run(new Date(now.getTime() + 24 * 3600_000))).toEqual({ pro: [], trial: ["Dùng thử Pro còn 1 ngày"], expired: [], far: [] });
  }, 60_000);

  it("gọi từ ngoài trước 19 giờ thì bỏ qua", async () => {
    const before = new Date("2026-12-28T05:00:00Z");
    expect(await dailyFromCron(null, before)).toEqual({ skipped: "Chưa tới giờ" });
  });
});

describe("đơn mua gói", () => {
  it("báo admin khi người dùng báo đã chuyển, báo người dùng khi admin xác nhận", async () => {
    const buyer = await newUser();
    const admin = await newUser("admin");
    const buyerPhone = device();
    const adminPhone = device("Máy tính");
    await saveDevice({ id: buyer.id, role: "user" }, buyerPhone);
    await saveDevice({ id: admin.id, role: "admin" }, adminPhone);
    const order = await db.aiOrder.create({ data: { userId: buyer.id, name: "Pro tháng", credits: 300, price: 69_000, days: 30, code: `AI ${randomUUID().slice(0, 4)}` } });

    await markSent(buyer, order.id);
    await flushPush();
    expect(titles(adminPhone.endpoint)).toEqual(["Có đơn mới chờ xác nhận"]);
    expect(sent.find((s) => s.endpoint === adminPhone.endpoint)?.url).toBe("/quan-tri/goi-ai");

    await decideOrder(admin.id, order.id, { action: "confirm" });
    await flushPush();
    expect(titles(buyerPhone.endpoint)).toEqual(["Đã cộng 300 lượt AI"]);
  });

  it("gói thành viên: báo khi gói bật, khi bị từ chối và khi admin tặng", async () => {
    const buyer = await newUser();
    const admin = await newUser("admin");
    const phone = device();
    await saveDevice({ id: buyer.id, role: "user" }, phone);
    const order = () => db.aiOrder.create({ data: { userId: buyer.id, name: "Max tháng", tier: "max", credits: 1200, price: 249_000, days: 30, status: "pending", code: `AI ${randomUUID().slice(0, 4)}` } });

    await decideOrder(admin.id, (await order()).id, { action: "confirm" });
    await decideOrder(admin.id, (await order()).id, { action: "reject", reason: "Chưa thấy tiền vào" });
    await giftAccount(admin.id, buyer.id, { kind: "plan", tier: "pro", days: 30, note: "" });
    await flushPush();
    expect(titles(phone.endpoint).sort()).toEqual(["Admin tặng bạn gói Pro", "Gói Max đã bật", "Đơn Max tháng chưa được duyệt"].sort());
    expect(sent.find((s) => s.title.startsWith("Đơn"))?.body).toBe("Chưa thấy tiền vào");
  });
});
