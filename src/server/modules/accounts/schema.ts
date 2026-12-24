import { z } from "zod";
import { cloudSchema } from "../cloudinary/service";

/**
 * Chọn kho có sẵn: dùng đúng DB hoặc Cloudinary mà một tài khoản (user) hay một dòng gán trước (pending) đang dùng.
 * Máy chủ tự lấy link và khóa đã mã hóa của nơi đó, nên trình duyệt không bao giờ thấy mật khẩu.
 */
export const sameAsSchema = z.object({ kind: z.enum(["user", "pending"]), id: z.number().int().positive() });

/**
 * Đổi DB của một tài khoản. dbUrl trống và không có sameAs là về DB chung trong .env.
 * leaveOld: không chuyển dữ liệu (ví dụ DB cũ đã hỏng), tài khoản bắt đầu sổ trống ở chỗ mới, dữ liệu cũ để nguyên ở chỗ cũ.
 */
export const setDatabaseSchema = z.object({
  dbUrl: z.string().trim().max(1000, "Link DB quá dài").default(""),
  sameAs: sameAsSchema.optional(),
  leaveOld: z.boolean().default(false),
});

/** Đổi Cloudinary của một tài khoản: shared là về Cloudinary chung, sameAs là dùng chung Cloudinary có sẵn, không thì nhập Cloudinary riêng. */
export const setImagesSchema = z.union([z.object({ shared: z.literal(true) }), z.object({ sameAs: sameAsSchema }), cloudSchema]);
export type SameAs = z.infer<typeof sameAsSchema>;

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

/** Thêm một link DB trống vào kho cấp tự động. App kiểm kết nối và dựng bảng trước khi lưu. */
export const storagePoolSchema = z.object({
  dbUrl: z.string("Nhập link DB").trim().min(1, "Nhập link DB").max(1000, "Link DB quá dài"),
  note: z.string().trim().max(255, "Ghi chú tối đa 255 ký tự").default(""),
});
export type StoragePoolInput = z.infer<typeof storagePoolSchema>;
