import { UPLOAD_PREFIX } from "@/lib/profile";
import { db } from "../db";
import { badRequest, notFound } from "../http/errors";
import type { AvatarInput } from "./schema";

/** Ảnh đã thu nhỏ còn 256 px trên trình duyệt nên chỉ vài chục KB; chặn ở 200 KB. */
const MAX_BYTES = 200_000;
const MAGIC: Record<string, (b: Buffer) => boolean> = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/webp": (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP",
};

/** Đọc data URL ảnh đại diện, kiểm đúng loại ảnh theo mấy byte đầu, không tin phần khai báo. */
export function parseAvatarImage(dataUrl: string) {
  const [head, base64] = dataUrl.split(",");
  const mime = head.slice("data:".length, head.indexOf(";"));
  const data = Buffer.from(base64 ?? "", "base64");
  if (!MAGIC[mime]?.(data)) throw badRequest("Ảnh chưa đúng định dạng", "avatarImage");
  if (data.length > MAX_BYTES) throw badRequest("Ảnh quá lớn, bạn chọn ảnh khác nhé", "avatarImage");
  return { mime, data };
}

/** Giá trị cột users.avatar cho ảnh vừa tải: thời điểm tải nằm trong địa chỉ ảnh, đổi ảnh là trình duyệt tải ảnh mới. */
export const uploadedAvatar = () => `${UPLOAD_PREFIX}${Date.now()}`;

export async function setAvatar(userId: number, input: AvatarInput) {
  if ("image" in input) {
    const { mime, data } = parseAvatarImage(input.image);
    const avatar = uploadedAvatar();
    await db.$transaction([
      db.userAvatar.upsert({ where: { userId }, create: { userId, mime, data }, update: { mime, data } }),
      db.user.update({ where: { id: userId }, data: { avatar } }),
    ]);
    return { avatar };
  }
  const avatar = input.preset === "auto" ? null : input.preset;
  // Bỏ ảnh tự tải: xóa luôn ảnh trong DB cho nhẹ.
  await db.$transaction([db.userAvatar.deleteMany({ where: { userId } }), db.user.update({ where: { id: userId }, data: { avatar } })]);
  return { avatar };
}

/** Ảnh tự tải của chính người đang đăng nhập. Địa chỉ có số phiên bản nên cho trình duyệt giữ lâu. */
export async function avatarResponse(userId: number) {
  const row = await db.userAvatar.findUnique({ where: { userId } });
  if (!row) throw notFound("ảnh đại diện");
  return new Response(new Uint8Array(row.data), { headers: { "Content-Type": row.mime, "Cache-Control": "private, max-age=31536000, immutable" } });
}
