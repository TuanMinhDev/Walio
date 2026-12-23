import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { z } from "zod";

/** Phần trả lời của trình duyệt sau khi quét mặt. Thư viện passkey kiểm kỹ từng trường khi xác thực. */
const object = (v: unknown) => typeof v === "object" && v !== null && typeof (v as { id?: unknown }).id === "string";
export const registrationBody = z.object({ response: z.custom<RegistrationResponseJSON>(object, "Thiếu dữ liệu quét mặt") });
export const loginBody = z.object({ response: z.custom<AuthenticationResponseJSON>(object, "Thiếu dữ liệu quét mặt") });
