import { z } from "zod";
import { emailSchema } from "@/server/auth/schema";

const text = (max: number) => z.string().trim().max(max).transform((v) => v || undefined).optional();
/** Cloudinary riêng không bắt buộc: để trống thì ảnh của người này lưu vào Cloudinary chung. */
const cloud = { cloudName: text(100), cloudKey: text(100), cloudSecret: text(200) };

export const storeSchema = z.object({
  email: emailSchema,
  dbUrl: z.string("Dán link DB").trim().min(1, "Dán link DB").max(1000, "Link DB quá dài"),
  ...cloud,
  note: z.string().trim().max(255).default(""),
});
export const storeUpdateSchema = z.object({
  ...cloud,
  /** Bỏ Cloudinary riêng, quay về Cloudinary chung. */
  clearCloud: z.boolean().optional(),
  note: z.string().trim().max(255).optional(),
});
/** keep=1: gỡ kho nhưng để dữ liệu lại trong DB riêng, không chuyển về DB chung. */
export const removeStoreQuery = z.object({ keep: z.enum(["0", "1"]).default("0") });

export type StoreInput = z.infer<typeof storeSchema>;
export type StoreUpdate = z.infer<typeof storeUpdateSchema>;
