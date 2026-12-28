import type { Prisma } from "@/generated/prisma/client";
import { monthRange, toDbDate } from "@/lib/dates";
import type { CurrentUser, PhotoDto, PhotoMonth } from "@/lib/types";
import { badRequest, notFound } from "@/server/http/errors";
import { ledger } from "@/server/ledger/context";
import { imageVariant } from "../cloudinary/api";
import { assertPhotoRoom } from "../ai-plans/access";
import { removeReceipt, uploadPhoto } from "../cloudinary/service";
import { transactionSelect, type TransactionRow } from "../transactions/repo";
import { createTransactions, toTransactionDto } from "../transactions/service";
import type { MomentInput } from "./schema";

type Owner = Pick<CurrentUser, "id" | "timezone" | "plan">;

/** Ảnh nhỏ vuông cho ô lịch và dải ảnh; ảnh lớn cho màn xem, đủ nét trên điện thoại mà nhẹ hơn ảnh gốc. */
const THUMB = "c_fill,w_240,h_240";
const LARGE = "c_limit,w_1280,h_1280";
/** Một tháng hiếm khi quá số này; chặn để một tháng chụp quá nhiều không làm trang nặng. */
const MONTH_LIMIT = 600;
const hasPhoto = { attachmentUrl: { not: null } } satisfies Prisma.TransactionWhereInput;
const newestFirst = [{ transactionDate: "desc" }, { id: "desc" }] satisfies Prisma.TransactionOrderByWithRelationInput[];

export function toPhotoDto(row: TransactionRow): PhotoDto {
  const dto = toTransactionDto(row);
  const url = dto.attachmentUrl ?? "";
  return { ...dto, kind: dto.source === "ocr" ? "receipt" : "moment", thumb: imageVariant(url, THUMB), large: imageVariant(url, LARGE) };
}

/** Ảnh của một tháng, gom theo ngày. Ngày mới nhất trước, trong ngày ảnh mới nhất trước. */
export async function listPhotoMonth(userId: number, month: string): Promise<PhotoMonth> {
  const { from, to } = monthRange(month);
  const rows = await ledger().transaction.findMany({
    where: { userId, ...hasPhoto, transactionDate: { gte: toDbDate(from), lte: toDbDate(to) } },
    select: transactionSelect,
    orderBy: newestFirst,
    take: MONTH_LIMIT,
  });
  const days = new Map<string, PhotoDto[]>();
  let spent = 0;
  for (const row of rows) {
    const photo = toPhotoDto(row);
    const list = days.get(photo.date);
    if (list) list.push(photo);
    else days.set(photo.date, [photo]);
    if (photo.type === "expense") spent += photo.amount;
  }
  return { month, count: rows.length, spent, days: [...days].map(([date, photos]) => ({ date, photos })) };
}

export async function recentPhotos(userId: number, limit: number) {
  const rows = await ledger().transaction.findMany({ where: { userId, ...hasPhoto }, select: transactionSelect, orderBy: newestFirst, take: limit });
  return rows.map(toPhotoDto);
}

/** Chụp món: kiểm số tiền, danh mục, ví trước, rồi kiểm còn lượt ảnh hôm nay, đúng hết mới tải ảnh lên rồi lưu thành một giao dịch kèm ảnh. */
export async function saveMoment(owner: Owner, input: MomentInput, image: Blob | null) {
  if (!image) throw badRequest("Chụp hoặc chọn một ảnh", "image");
  const [saved] = await createTransactions(owner, [input], async () => {
    await assertPhotoRoom(owner, "");
    return { source: "manual", attachmentUrl: await uploadPhoto(owner.id, image, "moment") };
  });
  return { id: saved.id };
}

/** Bỏ ảnh khỏi giao dịch, giữ giao dịch, rồi xóa ảnh trên Cloudinary. */
export async function removePhoto(userId: number, id: number) {
  const row = await ledger().transaction.findFirst({ where: { id, userId }, select: { attachmentUrl: true } });
  if (!row?.attachmentUrl) throw notFound("ảnh");
  await ledger().transaction.updateMany({ where: { id, userId }, data: { attachmentUrl: null } });
  await removeReceipt(row.attachmentUrl);
}
