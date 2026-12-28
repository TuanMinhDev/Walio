import { z } from "zod";
import { isPushEndpoint, PUSH_KINDS } from "@/lib/push";

/** Đăng ký của trình duyệt (PushSubscription.toJSON()) kèm tên máy. */
export const subscribeSchema = z.object({
  endpoint: z.string().max(2000).refine(isPushEndpoint, "Trình duyệt này không gửi được thông báo"),
  keys: z.object({ p256dh: z.string().min(1).max(255), auth: z.string().min(1).max(255) }),
  label: z.string().trim().min(1).max(60).default("Máy này"),
});
export type SubscribeInput = z.infer<typeof subscribeSchema>;

export const endpointSchema = z.object({ endpoint: z.string().min(1).max(2000) });
export const pushPrefsSchema = z.object({ off: z.array(z.enum(PUSH_KINDS)).max(PUSH_KINDS.length) });
