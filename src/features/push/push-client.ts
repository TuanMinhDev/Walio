"use client";
import { api } from "@/lib/api";
import { deviceLabel, detectPlatform, keyBytes } from "@/lib/push";
import type { PushStatus } from "@/lib/types";

const SYNCED_KEY = "push-synced";

async function registration() {
  await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  return navigator.serviceWorker.ready;
}

/** Đăng ký hiện có của trình duyệt này (chưa bật thì null). Không tự cài service worker. */
export async function currentSubscription() {
  if (!("serviceWorker" in navigator)) return null;
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

const sameKey = (sub: PushSubscription, publicKey: string) => {
  const key = sub.options.applicationServerKey;
  if (!key) return false;
  const a = new Uint8Array(key);
  const b = keyBytes(publicKey);
  return a.length === b.length && a.every((v, i) => v === b[i]);
};

/** Đăng ký với nhà mạng của trình duyệt. Khóa của app đã đổi thì hủy đăng ký cũ rồi đăng ký lại. */
async function subscribe(publicKey: string) {
  const reg = await registration();
  const existing = await reg.pushManager.getSubscription();
  if (existing && sameKey(existing, publicKey)) return existing;
  await existing?.unsubscribe();
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
}

const body = (sub: PushSubscription) => {
  const json = sub.toJSON();
  return { endpoint: json.endpoint!, keys: { p256dh: json.keys!.p256dh, auth: json.keys!.auth }, label: deviceLabel(detectPlatform()) };
};

/** SHA-256 của địa chỉ đăng ký, để biết máy này có trong danh sách máy đã bật không. */
export async function hashEndpoint(endpoint: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Bật thông báo trên máy này. Phải gọi ngay trong lúc bấm nút: iPhone chỉ hỏi quyền khi người dùng vừa chạm.
 * Trả "denied" nếu người dùng chặn.
 */
export async function enablePush(publicKey: string): Promise<PushStatus | "denied"> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return "denied";
  const sub = await subscribe(publicKey);
  return api.post<PushStatus>("/push/devices", body(sub));
}

/** Tắt trên máy này: báo máy chủ bỏ máy, rồi hủy đăng ký với nhà mạng. */
export async function disablePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await api.delete("/push/devices", { endpoint: sub.endpoint }).catch(() => undefined);
  await sub.unsubscribe();
}

/**
 * Mở app: máy đã bật thì gửi lại đăng ký hiện tại cho máy chủ (nhà mạng có thể đổi địa chỉ). Chỉ cập nhật máy đã là của người này,
 * không tự bật cho người khác dùng chung trình duyệt. Mỗi phiên mở app làm một lần.
 */
export async function syncPush() {
  if (!detectPlatform().supported || Notification.permission !== "granted" || sessionStorage.getItem(SYNCED_KEY)) return;
  sessionStorage.setItem(SYNCED_KEY, "1");
  const sub = await currentSubscription();
  if (!sub) return;
  const status = await api.get<PushStatus>("/push");
  const fresh = sameKey(sub, status.publicKey) ? sub : await subscribe(status.publicKey);
  await api.post("/push/devices", { ...body(fresh), refresh: true });
}
