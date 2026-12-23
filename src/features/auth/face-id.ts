import { browserSupportsWebAuthn, platformAuthenticatorIsAvailable, startAuthentication, startRegistration } from "@simplewebauthn/browser";
import type { PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/browser";
import { api } from "@/lib/api";

/** Máy có Face ID, Touch ID hoặc vân tay mà trình duyệt dùng được để đăng nhập. */
export async function canUseFaceId() {
  if (!browserSupportsWebAuthn()) return false;
  return platformAuthenticatorIsAvailable().catch(() => false);
}

/** Tên gọi quen thuộc trên từng loại máy. iPad đời mới tự nhận là Mac nhưng có màn cảm ứng. */
export function faceIdName() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "Face ID";
  if (/Macintosh/.test(ua)) return "Touch ID";
  return "vân tay";
}

/** Cách mở khóa tương ứng: Face ID thì nhìn vào máy, còn lại là chạm vân tay. */
export const unlockHint = (name: string) => (name === "Face ID" ? "nhìn vào máy" : "chạm vân tay");

/** Máy này đã bật, nhớ lại để màn đăng nhập mời dùng ngay. */
export const ENABLED_KEY = "da-bat-face-id";

export async function enableFaceId() {
  const optionsJSON = await api.post<PublicKeyCredentialCreationOptionsJSON>("/auth/passkeys/register-options");
  const response = await startRegistration({ optionsJSON });
  await api.post("/auth/passkeys", { response });
  localStorage.setItem(ENABLED_KEY, "1");
}

export async function loginWithFaceId() {
  const optionsJSON = await api.post<PublicKeyCredentialRequestOptionsJSON>("/auth/passkeys/login-options");
  const response = await startAuthentication({ optionsJSON });
  await api.post("/auth/passkeys/login", { response });
}

/** Người dùng bấm Hủy hoặc để hết giờ: không cần báo lỗi. */
export const isCancelled = (error: unknown) => error instanceof Error && (error.name === "NotAllowedError" || error.name === "AbortError");
