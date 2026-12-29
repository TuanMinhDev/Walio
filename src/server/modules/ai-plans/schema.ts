import { z } from "zod";
import { isBank } from "@/lib/banks";

const whole = (what: string, min: number, max: number) =>
  z.number(`Nhập ${what}`).int(`${what[0].toUpperCase()}${what.slice(1)} phải là số nguyên`).min(min, `Nhập ${what} từ ${min}`).max(max, `${what[0].toUpperCase()}${what.slice(1)} quá lớn`);

const credits = whole("số lượt", 1, 100_000);
const days = whole("số ngày", 1, 3650);
const tier = z.enum(["plus", "pro", "max"], "Chọn hạng gói");

/** Một gói admin bán: hạng Plus, Pro hay Max, lượt AI mỗi tháng, giá, số ngày. Giá từ 1.000đ, vì mã QR cần số tiền. */
export const planSchema = z.object({
  name: z.string("Nhập tên gói").trim().min(1, "Nhập tên gói").max(60, "Tên gói tối đa 60 ký tự"),
  tier,
  credits,
  price: whole("giá", 1000, 100_000_000),
  days,
  isActive: z.boolean().default(true),
});
export const planPatchSchema = planSchema.partial();
export type PlanInput = z.infer<typeof planSchema>;

/** Tên chủ tài khoản như app ngân hàng hiện: chữ in hoa không dấu. */
export const holderName = (name: string) =>
  name.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "D").toUpperCase().replace(/\s+/g, " ").trim();

export const bankSchema = z.object({
  bin: z.string("Chọn ngân hàng").refine(isBank, "Chọn ngân hàng"),
  account: z
    .string("Nhập số tài khoản")
    .transform((s) => s.replace(/[\s.-]/g, ""))
    .pipe(z.string().regex(/^[0-9A-Za-z]{4,19}$/, "Số tài khoản gồm 4 tới 19 chữ số hoặc chữ cái")),
  holder: z
    .string("Nhập tên chủ tài khoản")
    .transform(holderName)
    .pipe(z.string().min(2, "Nhập tên chủ tài khoản").max(50, "Tên chủ tài khoản quá dài").regex(/^[A-Z ]+$/, "Tên chủ tài khoản chỉ gồm chữ cái")),
});

/** Admin đổi tài khoản nhận tiền mua gói. */
export const billingSchema = z.object({ bank: bankSchema });
/** Công tắc phần gói trên trang Bảng giá. */
export const pricingSchema = z.object({ showTiers: z.boolean("Chọn bật hoặc tắt") });

/** Bấm mua một gói, hoặc nâng gói đang dùng lên một hạng cao hơn. */
export const startOrderSchema = z.union([z.object({ planId: z.number("Chọn gói").int().positive("Chọn gói") }), z.object({ upgrade: tier })], "Chọn gói");
/** Người dùng bấm Tôi đã chuyển khoản. */
export const sentSchema = z.object({ sent: z.literal(true) });

export const decideSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("confirm") }),
  z.object({ action: z.literal("reject"), reason: z.string().trim().max(255, "Lý do tối đa 255 ký tự").default("") }),
]);

/** Lượt AI mỗi tháng của một người: theo gói, một số khác (0 là chỉ dùng lượt được tặng), hoặc không giới hạn. */
export const accountAiSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("default") }),
  z.object({ mode: z.literal("unlimited") }),
  z.object({ mode: z.literal("custom"), credits: whole("số lượt", 0, 10_000) }),
]);
export type AccountAiInput = z.infer<typeof accountAiSchema>;

const note = z.string().trim().max(255, "Ghi chú tối đa 255 ký tự").default("");
/** Admin tặng một gói (hạng và số ngày), hoặc lượt AI lẻ dùng trong số ngày đó. */
export const giftSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("plan"), tier, days, note }),
  z.object({ kind: z.literal("credits"), credits, days, note }),
]);
export type GiftInput = z.infer<typeof giftSchema>;
