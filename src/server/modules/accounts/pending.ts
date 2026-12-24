import type { PendingStoreDto } from "@/lib/types";
import { normalizePhone, PHONE_RE } from "@/lib/phone";
import { emailSchema, phoneSchema, usernameSchema } from "@/server/auth/schema";
import { db } from "@/server/db";
import { describeDb } from "@/server/db-config";
import { badRequest, conflict, notFound } from "@/server/http/errors";
import { unseal } from "@/server/secrets";
import { assignPoolDb } from "./pool";
import { storeOf } from "./refs";
import type { PendingStoreInput } from "./schema";

/**
 * Gán trước nơi lưu cho người chưa đăng ký. Khi có người đăng ký đúng số điện thoại, email hoặc tên đăng nhập đã gán,
 * sổ và ảnh của họ vào thẳng DB riêng, Cloudinary riêng ngay từ đầu, không qua DB chung.
 * DB và kho ảnh chọn trong danh sách có sẵn; DB còn trống trong kho tự cấp được chọn thì giữ chỗ, không cấp cho người khác.
 */
const select = { id: true, account: true, dbLabel: true, cloudName: true, note: true, createdAt: true } as const;
const toDto = (row: { id: number; account: string; dbLabel: string | null; cloudName: string | null; note: string; createdAt: Date }): PendingStoreDto => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
});

export async function listPendingStores(): Promise<PendingStoreDto[]> {
  return (await db.pendingStore.findMany({ select, orderBy: { id: "desc" } })).map(toDto);
}

/** Có @ là email, giống số điện thoại là số điện thoại, còn lại là tên đăng nhập: chuẩn hóa như lúc đăng ký để hai bên khớp. */
function parseAccount(text: string) {
  const schema = text.includes("@") ? emailSchema : PHONE_RE.test(normalizePhone(text)) ? phoneSchema : usernameSchema;
  const result = schema.safeParse(text);
  if (!result.success) throw badRequest(result.error.issues[0].message, "account");
  return result.data;
}

export async function addPendingStore(adminId: number, input: PendingStoreInput): Promise<PendingStoreDto> {
  const account = parseAccount(input.account);
  const taken = await db.user.findFirst({ where: account.includes("@") ? { email: account } : PHONE_RE.test(account) ? { phone: account } : { username: account }, select: { id: true } });
  if (taken) throw conflict("Người này đã đăng ký rồi. Mở tài khoản của họ trong danh sách để chuyển kho.", "account");
  if (await db.pendingStore.findUnique({ where: { account } })) throw conflict("Đã gán trước cho người này rồi. Bỏ dòng cũ nếu muốn gán lại.", "account");

  // Kho chọn trong danh sách: lấy link và khóa đã lưu của kho đó. Kho đó là chỗ chung thì coi như không gán.
  const dbUrl = input.db ? (await storeOf(input.db, "db")).dbUrl : null;
  const cloud = input.images ? await storeOf(input.images, "images") : null;
  if (!dbUrl && !cloud?.cloudName) throw badRequest("Chọn một DB riêng hoặc một kho ảnh riêng", "db");
  const link = dbUrl ? unseal(dbUrl) : null;
  if (dbUrl && !link) throw badRequest("Không đọc được link của DB này, có thể JWT_SECRET đã đổi.", "db");

  const row = await db.pendingStore.create({
    data: {
      account, note: input.note, createdById: adminId,
      ...(dbUrl && link ? { dbUrl, dbLabel: describeDb(link) } : {}),
      ...(cloud?.cloudName ? { cloudName: cloud.cloudName, cloudKey: cloud.cloudKey, cloudSecret: cloud.cloudSecret } : {}),
    },
    select,
  });
  return toDto(row);
}

/** Bỏ việc gán trước. Database và bảng đã dựng trong DB riêng thì để nguyên, không có dữ liệu của ai trong đó. */
export async function removePendingStore(id: number) {
  const { count } = await db.pendingStore.deleteMany({ where: { id } });
  if (!count) throw notFound("dòng gán trước");
}

/**
 * Gọi ngay sau khi tạo tài khoản: nếu admin đã gán trước cho email hoặc tên đăng nhập này thì
 * chuyển dòng gán trước thành nơi lưu của tài khoản. Trả về true nếu có nhận.
 */
export async function claimPendingStore(user: { id: number; email: string | null; username: string | null; phone?: string | null }) {
  const accounts = [user.email, user.phone, user.username].filter((a): a is string => !!a);
  if (!accounts.length) return false;
  const pending = await db.pendingStore.findFirst({ where: { account: { in: accounts } } });
  if (!pending) return false;
  const { dbUrl, dbLabel, cloudName, cloudKey, cloudSecret, note, createdById } = pending;
  await db.$transaction([
    db.userStore.create({ data: { userId: user.id, dbUrl, dbLabel, cloudName, cloudKey, cloudSecret, note, createdById } }),
    db.pendingStore.delete({ where: { id: pending.id } }),
  ]);
  // DB lấy từ kho tự cấp thì giờ đã thuộc về người này.
  await assignPoolDb(dbUrl, user.id);
  return true;
}
