import type { PendingStoreDto } from "@/lib/types";
import { normalizePhone, PHONE_RE } from "@/lib/phone";
import { emailSchema, phoneSchema, usernameSchema } from "@/server/auth/schema";
import { db } from "@/server/db";
import { describeDb } from "@/server/db-config";
import { badRequest, conflict, notFound } from "@/server/http/errors";
import { clientFor, dropClient, sameDatabase } from "@/server/ledger/clients";
import { applyMigrations } from "@/server/ledger/migrate";
import { syncSystemCategories } from "@/server/ledger/prepare";
import { seal } from "@/server/secrets";
import { checkCloud, cloudSchema } from "../cloudinary/service";
import { checkDbUrl, ensureDatabase } from "./database";
import type { PendingStoreInput } from "./schema";

/**
 * Gán trước nơi lưu cho người chưa đăng ký. Khi có người đăng ký đúng email hoặc tên đăng nhập đã gán,
 * sổ và ảnh của họ vào thẳng DB riêng, Cloudinary riêng ngay từ đầu, không qua DB chung.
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

/** Vào thử DB, tạo database và bảng sẵn, để lúc người đó đăng ký không còn gì phải dựng. */
export async function prepareDatabase(url: string) {
  checkDbUrl(url);
  if (sameDatabase(url, process.env.DATABASE_URL ?? "")) throw badRequest("Đây là DB chung trong .env. Người chưa gán vốn đã dùng DB này.", "dbUrl");
  await ensureDatabase(url);
  try {
    const client = clientFor(url);
    await applyMigrations(client);
    await syncSystemCategories(client);
  } catch (error) {
    console.error("Gán trước kho riêng:", error);
    await dropClient(url);
    throw badRequest("Chưa dựng được kho trong DB này. Kiểm tra link và quyền tạo bảng của tài khoản DB.", "dbUrl");
  }
}

export async function addPendingStore(adminId: number, input: PendingStoreInput): Promise<PendingStoreDto> {
  const account = parseAccount(input.account);
  const taken = await db.user.findFirst({ where: account.includes("@") ? { email: account } : { username: account }, select: { id: true } });
  if (taken) throw conflict("Người này đã đăng ký rồi. Mở tài khoản của họ trong danh sách để gán.", "account");
  if (await db.pendingStore.findUnique({ where: { account } })) throw conflict("Đã gán trước cho người này rồi. Xóa dòng cũ nếu muốn gán lại.", "account");

  const wantsCloud = Boolean(input.cloudName || input.apiKey || input.apiSecret);
  if (!input.dbUrl && !wantsCloud) throw badRequest("Nhập link DB riêng hoặc Cloudinary riêng", "dbUrl");
  let cloud = {};
  if (wantsCloud) {
    const parsed = cloudSchema.safeParse({ cloudName: input.cloudName, apiKey: input.apiKey, apiSecret: input.apiSecret });
    if (!parsed.success) throw badRequest(parsed.error.issues[0].message, String(parsed.error.issues[0].path[0] ?? "cloudName"));
    const creds = await checkCloud(parsed.data, null);
    cloud = { cloudName: creds.cloudName, cloudKey: creds.apiKey, cloudSecret: seal(creds.apiSecret) };
  }
  if (input.dbUrl) await prepareDatabase(input.dbUrl);

  const row = await db.pendingStore.create({
    data: {
      account, note: input.note, createdById: adminId, ...cloud,
      ...(input.dbUrl ? { dbUrl: seal(input.dbUrl), dbLabel: describeDb(input.dbUrl) } : {}),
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
  return true;
}
