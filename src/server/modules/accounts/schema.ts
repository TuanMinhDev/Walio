import { z } from "zod";
import { cloudSchema } from "../cloudinary/service";

/**
 * Đổi DB của một tài khoản. dbUrl trống là về DB chung trong .env.
 * leaveOld: không chuyển dữ liệu (ví dụ DB cũ đã hỏng), tài khoản bắt đầu sổ trống ở chỗ mới, dữ liệu cũ để nguyên ở chỗ cũ.
 */
export const setDatabaseSchema = z.object({
  dbUrl: z.string().trim().max(1000, "Link DB quá dài").default(""),
  leaveOld: z.boolean().default(false),
});

/** Đổi Cloudinary của một tài khoản: shared là về Cloudinary chung, không thì nhập Cloudinary riêng. */
export const setImagesSchema = z.union([z.object({ shared: z.literal(true) }), cloudSchema]);

export const accountNoteSchema = z.object({ note: z.string().trim().max(255, "Ghi chú tối đa 255 ký tự") });

export type SetDatabaseInput = z.infer<typeof setDatabaseSchema>;
export type SetImagesInput = z.infer<typeof setImagesSchema>;

/**
 * Gán trước cho người chưa đăng ký. account là email hoặc tên đăng nhập người đó sẽ dùng.
 * Cần ít nhất link DB hoặc Cloudinary; ba ô Cloudinary để trống cả ba là dùng Cloudinary chung.
 */
export const pendingStoreSchema = z.object({
  account: z.string("Nhập email hoặc tên đăng nhập").trim().toLowerCase().min(1, "Nhập email hoặc tên đăng nhập").max(191),
  dbUrl: z.string().trim().max(1000, "Link DB quá dài").default(""),
  cloudName: z.string().trim().max(100).default(""),
  apiKey: z.string().trim().max(100).default(""),
  apiSecret: z.string().trim().max(200).default(""),
  note: z.string().trim().max(255, "Ghi chú tối đa 255 ký tự").default(""),
});
export type PendingStoreInput = z.infer<typeof pendingStoreSchema>;
