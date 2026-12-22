import { createHash } from "node:crypto";
import type { CloudCreds } from "@/server/ledger/context";

/** Gọi thẳng REST API của Cloudinary, không cần thư viện. Tài liệu: cloudinary.com/documentation/upload_images */
const API = "https://api.cloudinary.com/v1_1";
const TIMEOUT_MS = 20_000;

/** Chữ ký: SHA-1 của các tham số xếp theo tên, nối bằng &, rồi ghép khóa bí mật. */
export function sign(params: Record<string, string>, apiSecret: string) {
  const text = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return createHash("sha1").update(text + apiSecret).digest("hex");
}

export class CloudError extends Error {}

async function call(url: string, init: RequestInit) {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new CloudError("Không tới được Cloudinary, kiểm tra mạng rồi thử lại");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const reason = data?.error?.message ?? `mã ${response.status}`;
    throw new CloudError(response.status === 401 ? `Cloudinary từ chối khóa: ${reason}` : `Cloudinary báo lỗi: ${reason}`);
  }
  return data;
}

/** Kiểm cloud name, API key, API secret có đúng không. */
export async function ping({ cloudName, apiKey, apiSecret }: CloudCreds) {
  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
  await call(`${API}/${encodeURIComponent(cloudName)}/ping`, { headers: { Authorization: `Basic ${auth}` } });
}

/**
 * Tải ảnh lên, Cloudinary tự đặt tên ngẫu nhiên. Trả về link https của ảnh.
 * image là link https thì Cloudinary tự tải ảnh từ link đó về, dùng khi chép ảnh sang Cloudinary khác.
 */
export async function uploadImage(creds: CloudCreds, image: Blob | string, folder: string): Promise<string> {
  const params = { folder, timestamp: String(Math.floor(Date.now() / 1000)) };
  const form = new FormData();
  form.set("file", image);
  form.set("api_key", creds.apiKey);
  for (const [k, v] of Object.entries(params)) form.set(k, v);
  form.set("signature", sign(params, creds.apiSecret));
  const data = await call(`${API}/${encodeURIComponent(creds.cloudName)}/image/upload`, { method: "POST", body: form });
  if (typeof data?.secure_url !== "string") throw new CloudError("Cloudinary không trả về link ảnh");
  return data.secure_url;
}

/** Đọc cloud name và public id từ link ảnh: https://res.cloudinary.com/<cloud>/image/upload/v123/<public id>.<đuôi> */
export function parseImageUrl(url: string) {
  const match = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i.exec(url);
  return match ? { cloudName: match[1], publicId: decodeURIComponent(match[2]) } : null;
}

/**
 * Link của cùng ảnh nhưng đã đổi cỡ, ví dụ "c_fill,w_240,h_240" cho ảnh nhỏ vuông. Cloudinary tạo bản này khi có người
 * xem lần đầu rồi lưu đệm, không tốn chỗ lưu. q_auto, f_auto: tự chọn chất lượng và định dạng nhẹ nhất cho trình duyệt.
 * Link không phải của Cloudinary thì giữ nguyên.
 */
export function imageVariant(url: string, transform: string) {
  return url.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/, `$1${transform},q_auto,f_auto/`);
}

export async function destroyImage(creds: CloudCreds, publicId: string) {
  const params = { public_id: publicId, timestamp: String(Math.floor(Date.now() / 1000)) };
  const form = new FormData();
  form.set("api_key", creds.apiKey);
  for (const [k, v] of Object.entries(params)) form.set(k, v);
  form.set("signature", sign(params, creds.apiSecret));
  await call(`${API}/${encodeURIComponent(creds.cloudName)}/image/destroy`, { method: "POST", body: form });
}
