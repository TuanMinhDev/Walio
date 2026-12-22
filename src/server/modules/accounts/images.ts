import type { PrismaClient } from "@/generated/prisma/client";
import type { ImageMoveSummary } from "@/lib/types";
import { AppError } from "@/server/http/errors";
import type { CloudCreds } from "@/server/ledger/context";
import { CloudError, destroyImage, parseImageUrl, uploadImage } from "../cloudinary/api";

/** Chép vài ảnh cùng lúc cho nhanh, không quá nhiều để Cloudinary không chặn. */
const PARALLEL = 4;

type Copy = { id: number; oldUrl: string; newUrl: string; old: { cloudName: string; publicId: string } };

/**
 * Chạy run cho từng phần tử, tối đa PARALLEL việc cùng lúc. Một việc lỗi thì không nhận việc mới,
 * nhưng vẫn chờ các việc đang chạy xong rồi mới báo lỗi, để bước dọn dẹp thấy đủ mọi bản đã chép.
 */
async function eachLimited<T>(items: T[], run: (item: T) => Promise<void>) {
  let next = 0;
  let failed = false;
  let failure: unknown;
  const worker = async () => {
    while (!failed && next < items.length) {
      const item = items[next++];
      try {
        await run(item);
      } catch (error) {
        if (!failed) failure = error;
        failed = true;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, items.length) }, worker));
  if (failed) throw failure;
}

/** Thư mục của ảnh cũ, giữ nguyên ở Cloudinary mới: so-thu-chi/anh/u5/abc → so-thu-chi/anh/u5. */
const folderOf = (publicId: string, userId: number) => (publicId.includes("/") ? publicId.slice(0, publicId.lastIndexOf("/")) : `so-thu-chi/anh/u${userId}`);

/**
 * Chuyển mọi ảnh của một tài khoản sang Cloudinary đích:
 * 1. Cloudinary đích tự tải từng ảnh từ link cũ (không cần khóa của Cloudinary cũ).
 * 2. Một ảnh lỗi thì xóa các bản vừa chép và báo lỗi: sổ và ảnh cũ chưa đổi gì.
 * 3. Đủ hết thì sửa link trong sổ, chạy commit (lưu lựa chọn Cloudinary mới). commit lỗi thì trả link cũ, xóa bản mới.
 * 4. Cuối cùng xóa ảnh ở Cloudinary cũ nếu có khóa của nó; không có khóa thì để lại và đếm vào leftBehind.
 * Ảnh không phải của Cloudinary, hoặc đã ở Cloudinary đích, thì giữ nguyên.
 */
export async function moveImages(
  client: PrismaClient,
  userId: number,
  target: CloudCreds,
  known: CloudCreds[],
  commit: () => Promise<void>,
): Promise<ImageMoveSummary> {
  const rows = await client.transaction.findMany({ where: { userId, attachmentUrl: { not: null } }, select: { id: true, attachmentUrl: true } });
  const todo = rows.flatMap((r) => {
    const old = parseImageUrl(r.attachmentUrl!);
    return old && old.cloudName !== target.cloudName ? [{ id: r.id, oldUrl: r.attachmentUrl!, old }] : [];
  });
  const copies: Copy[] = [];
  const dropCopies = () => Promise.all(copies.map((c) => destroyImage(target, parseImageUrl(c.newUrl)!.publicId).catch(() => undefined)));

  try {
    await eachLimited(todo, async (item) => {
      copies.push({ ...item, newUrl: await uploadImage(target, item.oldUrl, folderOf(item.old.publicId, userId)) });
    });
  } catch (error) {
    await dropCopies();
    const reason = error instanceof CloudError ? error.message : "lỗi không rõ";
    throw new AppError(502, `Chưa chép được ảnh sang Cloudinary mới (${reason}). Ảnh vẫn ở chỗ cũ, chưa đổi gì.`);
  }

  const relink = (pick: (c: Copy) => string) =>
    client.$transaction(copies.map((c) => client.transaction.update({ where: { id: c.id }, data: { attachmentUrl: pick(c) }, select: { id: true } })));
  try {
    if (copies.length) await relink((c) => c.newUrl);
    await commit();
  } catch (error) {
    if (copies.length) await relink((c) => c.oldUrl).catch((back) => console.error("Chưa trả được link ảnh cũ:", back));
    await dropCopies();
    throw error;
  }

  let leftBehind = 0;
  await eachLimited(copies, async (c) => {
    const creds = known.find((k) => k.cloudName === c.old.cloudName);
    if (!creds) {
      leftBehind++;
      return;
    }
    await destroyImage(creds, c.old.publicId).catch(() => leftBehind++);
  });
  return { moved: copies.length, kept: rows.length - todo.length, leftBehind };
}
