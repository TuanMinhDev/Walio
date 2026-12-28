import type { Role } from "./types";

/** Các loại thông báo đẩy. orders chỉ admin nhận, còn lại cho người có sổ. */
export const PUSH_KINDS = ["daily", "budget", "debt", "plan", "orders"] as const;
export type PushKind = (typeof PUSH_KINDS)[number];

export const PUSH_KIND_INFO: Record<PushKind, { title: string; text: string }> = {
  daily: { title: "Nhắc ghi sổ", text: "Khoảng 20 giờ, nếu hôm đó bạn chưa ghi khoản nào" },
  budget: { title: "Ngân sách", text: "Khi tiêu tới 80% và khi vượt ngân sách tháng" },
  debt: { title: "Khoản nợ", text: "Trước ngày đến hạn một ngày và đúng ngày đến hạn" },
  plan: { title: "Gói", text: "Khi admin duyệt đơn, tặng gói hoặc lượt AI, và khi gói sắp hết hạn" },
  orders: { title: "Đơn chờ xác nhận", text: "Khi có người báo đã chuyển khoản mua gói" },
};

export const kindsFor = (role: Role): PushKind[] => PUSH_KINDS.filter((k) => (role === "admin" ? k === "orders" : k !== "orders"));

/** Cột users.push_off ("daily,debt") thành danh sách loại đã tắt; bỏ qua chữ lạ. */
export const parseOff = (value: string) => value.split(",").filter((k): k is PushKind => (PUSH_KINDS as readonly string[]).includes(k));

/**
 * Nhà mạng gửi thông báo của các trình duyệt (Chrome/Android, Safari/iPhone, Firefox, Edge).
 * Máy chủ chỉ gửi tới các địa chỉ này, để không ai đăng ký một địa chỉ nội bộ bắt máy chủ gọi tới.
 */
export const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^(.+\.)?push\.apple\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^(.+\.)?notify\.windows\.com$/];
export function isPushEndpoint(endpoint: string) {
  const url = URL.parse(endpoint);
  return url?.protocol === "https:" && PUSH_HOSTS.some((host) => host.test(url.hostname));
}

export type PushPlatform = {
  ios: boolean;
  android: boolean;
  /** Đang mở từ biểu tượng trên màn hình chính (không có thanh địa chỉ). */
  standalone: boolean;
  /** Trình duyệt trong Zalo, Facebook, Messenger, Instagram, TikTok: không bật thông báo được, phải mở bằng Safari/Chrome. */
  inApp: string | null;
  /** Trình duyệt có đủ Service Worker + Push API. iPhone chỉ có khi đã ghim ra màn hình chính (iOS 16.4 trở lên). */
  supported: boolean;
};

const IN_APP: [RegExp, string][] = [[/Zalo/i, "Zalo"], [/FBAN|FBAV|FB_IAB/i, "Facebook"], [/Messenger/i, "Messenger"], [/Instagram/i, "Instagram"], [/musical_ly|TikTok|BytedanceWebview/i, "TikTok"]];

/** Nhận diện máy từ trình duyệt. Chỉ gọi ở phía trình duyệt. */
export function detectPlatform(): PushPlatform {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  return { ios, android: /Android/i.test(ua), standalone, inApp: IN_APP.find(([re]) => re.test(ua))?.[1] ?? null, supported };
}

/** Tên máy hiện trong danh sách máy đã bật. */
export function deviceLabel(p: Pick<PushPlatform, "ios" | "android">) {
  if (p.ios) return /iPad/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent)) ? "iPad" : "iPhone";
  if (p.android) return "Android";
  return "Máy tính";
}

/** Khóa công khai VAPID (base64url) thành dạng PushManager.subscribe cần. */
export function keyBytes(base64url: string) {
  const base64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}
