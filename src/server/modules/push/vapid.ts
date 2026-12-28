import webpush from "web-push";
import { db } from "@/server/db";
import { seal, unseal } from "@/server/secrets";

const PUBLIC_KEY = "push_vapid_public";
const PRIVATE_KEY = "push_vapid_private";

export type Vapid = { publicKey: string; privateKey: string };
let cached: Vapid | null = null;

async function read(): Promise<Vapid | "broken" | null> {
  const rows = await db.appSetting.findMany({ where: { key: { in: [PUBLIC_KEY, PRIVATE_KEY] } } });
  const publicKey = rows.find((r) => r.key === PUBLIC_KEY)?.value;
  const sealed = rows.find((r) => r.key === PRIVATE_KEY)?.value;
  if (!publicKey || !sealed) return rows.length ? "broken" : null;
  const privateKey = unseal(sealed);
  return privateKey ? { publicKey, privateKey } : "broken";
}

/**
 * Cặp khóa VAPID để Google, Apple, Mozilla biết thông báo do app này gửi. Không cần nhập ở .env:
 * lần đầu cần thì tự tạo, cất vào app_settings, khóa riêng được mã hóa như các khóa khác.
 * Khóa cũ hỏng (đổi JWT_SECRET) thì tạo cặp mới và bỏ các máy đã đăng ký theo cặp cũ: người dùng bật lại thông báo là được.
 */
export async function vapidKeys(): Promise<Vapid> {
  if (cached) return cached;
  const found = await read();
  if (found && found !== "broken") return (cached = found);
  if (found === "broken") {
    await db.appSetting.deleteMany({ where: { key: { in: [PUBLIC_KEY, PRIVATE_KEY] } } });
    await db.pushDevice.deleteMany();
  }
  const fresh = webpush.generateVAPIDKeys();
  try {
    await db.appSetting.createMany({ data: [{ key: PUBLIC_KEY, value: fresh.publicKey }, { key: PRIVATE_KEY, value: seal(fresh.privateKey) }] });
  } catch {
    // Hai yêu cầu cùng tạo lần đầu: một bên ghi được, bên kia đọc lại cặp đã ghi.
  }
  const saved = await read();
  if (!saved || saved === "broken") throw new Error("Không tạo được khóa gửi thông báo đẩy");
  return (cached = saved);
}

/** Người gửi ghi trong khóa VAPID: địa chỉ web thật trên Vercel. Apple từ chối nếu không phải https: hoặc mailto:. */
export const vapidSubject = () =>
  process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "mailto:thongbao@example.com";

/** Cho test: quên khóa đã đọc. */
export const forgetVapid = () => {
  cached = null;
};
