/*
 * Service worker của Quản Lý Chi Tiêu: chỉ lo thông báo đẩy (Web Push), không lưu trang để dùng ngoại tuyến.
 * Nhận thông báo cả khi đã tắt app (Android/Chrome, máy tính) hoặc khi app đã ghim ra màn hình chính (iPhone, iOS 16.4+).
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Quản Lý Chi Tiêu";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      tag: data.tag || undefined,
      renotify: Boolean(data.tag),
      data: { url: data.url || "/" },
    }),
  );
});

/* Bấm vào thông báo: mở đúng trang. App đang mở thì chuyển cửa sổ đó sang trang ấy, chưa mở thì mở mới. */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (open) return open.focus().then((w) => (w && "navigate" in w ? w.navigate(target) : w));
      return self.clients.openWindow(target);
    }),
  );
});
