import { after } from "next/server";
import webpush, { type PushSubscription, type RequestOptions } from "web-push";
import { Prisma } from "@/generated/prisma/client";
import { parseOff, type PushKind } from "@/lib/push";
import { db } from "@/server/db";
import { vapidKeys, vapidSubject } from "./vapid";

/** Nội dung một thông báo. Hiện cả trên màn hình khóa nên không ghi số dư hay số tiền trong sổ. */
export type PushMessage = { title: string; body: string; url: string; tag?: string };

type Transport = (subscription: PushSubscription, payload: string, options: RequestOptions) => Promise<{ statusCode: number }>;
const realTransport: Transport = (subscription, payload, options) => webpush.sendNotification(subscription, payload, options);
let transport = realTransport;
/** Cho test: thay chỗ gửi thật bằng hàm giả. null là dùng lại chỗ gửi thật. */
export const setPushTransport = (fake: Transport | null) => {
  transport = fake ?? realTransport;
};

/** Ghi khóa đã gửi. Khóa đã có (gửi rồi) thì trả false. */
async function claim(userId: number, key: string) {
  try {
    await db.pushSent.create({ data: { userId, key } });
    return true;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return false;
    throw error;
  }
}

const statusOf = (error: unknown) => (typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 0);

/**
 * Gửi tới mọi máy đã bật thông báo của một người. Loại đã tắt thì bỏ. Có key thì mỗi key chỉ gửi một lần
 * (cron chạy lại hay sửa giao dịch nhiều lần cũng không báo lặp). Máy đã gỡ app hoặc hủy quyền (404/410) thì xóa.
 * kind "test" là nút Gửi thử: luôn gửi. Trả số máy nhận được.
 */
export async function pushTo(userId: number, kind: PushKind | "test", message: PushMessage, key?: string): Promise<number> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { pushOff: true, pushDevices: true } });
  if (!user?.pushDevices.length) return 0;
  if (kind !== "test" && parseOff(user.pushOff).includes(kind)) return 0;
  if (key && !(await claim(userId, key))) return 0;

  const vapid = await vapidKeys();
  const payload = JSON.stringify({ ...message, tag: message.tag ?? kind });
  const options: RequestOptions = { TTL: 12 * 3600, urgency: "normal", vapidDetails: { subject: vapidSubject(), ...vapid } };
  const results = await Promise.all(
    user.pushDevices.map(async (device) => {
      try {
        await transport({ endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } }, payload, options);
        return device.id;
      } catch (error) {
        const status = statusOf(error);
        if (status === 404 || status === 410) await db.pushDevice.deleteMany({ where: { id: device.id } });
        else console.warn(`Thông báo đẩy tới máy ${device.id} lỗi ${status || ""}:`, error instanceof Error ? error.message : error);
        return null;
      }
    }),
  );
  const delivered = results.filter((id): id is number => id !== null);
  if (delivered.length) await db.pushDevice.updateMany({ where: { id: { in: delivered } }, data: { lastSentAt: new Date() } });
  return delivered.length;
}

/** Gửi cho mọi admin (đơn mua gói mới chờ xác nhận). */
export async function pushToAdmins(kind: PushKind, message: PushMessage, key?: string) {
  const admins = await db.user.findMany({ where: { role: "admin", pushDevices: { some: {} } }, select: { id: true } });
  await Promise.all(admins.map((a) => pushTo(a.id, kind, message, key)));
}

const pending = new Set<Promise<unknown>>();

/**
 * Chạy việc gửi thông báo sau khi đã trả lời người dùng, để bấm Lưu không phải chờ nhà mạng.
 * Ngoài một yêu cầu web (test, script) thì chạy luôn. Lỗi chỉ ghi log, không làm hỏng việc chính.
 */
export function later(task: () => Promise<unknown>) {
  const run = () => {
    const job = task().catch((error) => console.error("Thông báo đẩy:", error));
    pending.add(job);
    return job.finally(() => pending.delete(job));
  };
  try {
    after(run);
  } catch {
    void run();
  }
}

/** Cho test: chờ các thông báo đang gửi xong. */
export const flushPush = () => Promise.all([...pending]);
