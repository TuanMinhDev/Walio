import { reloadTo } from "./reload-to";

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly field?: string) {
    super(message);
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
const LOGIN_PATH = "/dang-nhap";

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response;
  // FormData (có tệp) để trình duyệt tự đặt Content-Type, còn lại gửi JSON.
  const isForm = body instanceof FormData;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined || isForm ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Không kết nối được máy chủ, bạn kiểm tra mạng rồi thử lại", 0);
  }
  const data = await response.json().catch(() => null);
  if (response.ok) return data as T;
  // Phiên hết hạn giữa chừng thì quay lại màn đăng nhập.
  if (response.status === 401 && location.pathname !== LOGIN_PATH) reloadTo(LOGIN_PATH);
  throw new ApiError(data?.message ?? "Có lỗi xảy ra, bạn thử lại sau", response.status, data?.field);
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T = unknown>(path: string, body?: unknown) => request<T>("POST", path, body),
  /** Gửi form có tệp: ảnh hóa đơn, ghi âm. */
  upload: <T = unknown>(path: string, form: FormData) => request<T>("POST", path, form),
  put: <T = unknown>(path: string, body: unknown) => request<T>("PUT", path, body),
  patch: <T = unknown>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: <T = unknown>(path: string) => request<T>("DELETE", path),
};

/** Ghép query string, bỏ giá trị rỗng. */
export function withQuery(path: string, params: Record<string, string | number | null | undefined>) {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "");
  return entries.length ? `${path}?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)]))}` : path;
}
