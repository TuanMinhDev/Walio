import { createHash } from "node:crypto";
import { kindsFor, parseOff, type PushKind } from "@/lib/push";
import type { CurrentUser, PushStatus } from "@/lib/types";
import { db } from "@/server/db";
import { notFound } from "@/server/http/errors";
import type { SubscribeInput } from "./schema";
import { pushTo } from "./send";
import { vapidKeys } from "./vapid";

type Account = Pick<CurrentUser, "id" | "role">;

export const endpointHash = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex");

/** Khóa công khai, loại thông báo đang bật, các máy đã bật thông báo. */
export async function pushStatus(user: Account): Promise<PushStatus> {
  const [{ publicKey }, row] = await Promise.all([
    vapidKeys(),
    db.user.findUniqueOrThrow({ where: { id: user.id }, select: { pushOff: true, pushDevices: { orderBy: { createdAt: "desc" } } } }),
  ]);
  const off = parseOff(row.pushOff);
  return {
    publicKey,
    kinds: kindsFor(user.role).map((kind) => ({ kind, on: !off.includes(kind) })),
    devices: row.pushDevices.map((d) => ({ id: d.id, label: d.label, endpointHash: d.endpointHash, createdAt: d.createdAt.toISOString(), lastSentAt: d.lastSentAt?.toISOString() ?? null })),
  };
}

/**
 * Bật thông báo trên máy này. Máy đã có (bật lại, hoặc trước đó tài khoản khác bật trên cùng trình duyệt) thì chuyển sang người đang bật.
 * refresh: app tự đồng bộ lúc mở, chỉ cập nhật máy đã là của người này, không tự bật cho người khác dùng chung trình duyệt.
 */
export async function saveDevice(user: Account, input: SubscribeInput, refresh = false) {
  const hash = endpointHash(input.endpoint);
  const data = { userId: user.id, endpoint: input.endpoint, p256dh: input.keys.p256dh, auth: input.keys.auth, label: input.label };
  if (refresh) {
    await db.pushDevice.updateMany({ where: { endpointHash: hash, userId: user.id }, data });
  } else {
    await db.pushDevice.upsert({ where: { endpointHash: hash }, create: { ...data, endpointHash: hash }, update: data });
  }
  return pushStatus(user);
}

/** Tắt trên máy này (hoặc lúc đăng xuất): bỏ máy theo địa chỉ đăng ký. */
export async function forgetDevice(user: Account, endpoint: string) {
  await db.pushDevice.deleteMany({ where: { endpointHash: endpointHash(endpoint), userId: user.id } });
  return pushStatus(user);
}

/** Bỏ một máy khác trong danh sách, ví dụ điện thoại cũ đã bán. */
export async function removeDevice(user: Account, id: number) {
  const { count } = await db.pushDevice.deleteMany({ where: { id, userId: user.id } });
  if (!count) throw notFound("máy");
  return pushStatus(user);
}

/** Lưu các loại thông báo đã tắt. Loại không dành cho tài khoản này thì bỏ qua. */
export async function savePushPrefs(user: Account, off: PushKind[]) {
  const allowed = kindsFor(user.role);
  await db.user.update({ where: { id: user.id }, data: { pushOff: [...new Set(off)].filter((k) => allowed.includes(k)).join(",") } });
  return pushStatus(user);
}

/** Nút Gửi thử: gửi ngay tới mọi máy đã bật của người này. */
export async function sendTestPush(user: Account) {
  const sent = await pushTo(user.id, "test", { title: "Thông báo đã bật", body: "Từ giờ app sẽ nhắc bạn ở đây. Bấm vào để mở app.", url: "/" });
  return { sent };
}
