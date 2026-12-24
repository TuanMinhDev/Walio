import type { Prisma, PrismaClient, UserStore } from "@/generated/prisma/client";
import { fromDbDate } from "@/lib/dates";
import type { AccountDetail, AccountDto, ImageMoveSummary, MoveSummary } from "@/lib/types";
import { db } from "@/server/db";
import { describeDb } from "@/server/db-config";
import { AppError, badRequest, notFound } from "@/server/http/errors";
import { dropClient, sameDatabase } from "@/server/ledger/clients";
import type { CloudCreds } from "@/server/ledger/context";
import { moveLedger } from "@/server/ledger/move";
import { forgetPrepared } from "@/server/ledger/prepare";
import { openStoreDb, storeCloud, storeDbUrl } from "@/server/ledger/resolve";
import { seal } from "@/server/secrets";
import type { AddKeyInput } from "../ai/schema";
import { addKey, keyState, keysOf } from "../ai/keys";
import { checkCloud, sharedCloud } from "../cloudinary/service";
import { checkDbUrl, ensureDatabase } from "./database";
import { moveImages } from "./images";
import { recycleDbIfEmpty } from "./pool";
import type { SameAs, SetDatabaseInput, SetImagesInput } from "./schema";

const memberSelect = {
  id: true, name: true, email: true, username: true, phone: true, birthday: true, gender: true, role: true, timezone: true, currency: true, createdAt: true, store: true,
} satisfies Prisma.UserSelect;
type Member = Prisma.UserGetPayload<{ select: typeof memberSelect }>;
type StoreFields = Pick<UserStore, "dbUrl" | "dbLabel" | "cloudName" | "cloudKey" | "cloudSecret" | "note">;

/** Tài khoản người dùng. Admin không có sổ nên không gán kho. */
async function member(id: number): Promise<Member> {
  const user = await db.user.findUnique({ where: { id }, select: memberSelect });
  if (!user || user.role === "admin") throw notFound("tài khoản");
  return user;
}

function toDto(user: Member, ai: AccountDto["ai"], sharedName: string | null): AccountDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
    phone: user.phone,
    birthday: user.birthday ? fromDbDate(user.birthday) : null,
    gender: user.gender,
    createdAt: user.createdAt.toISOString(),
    db: { label: user.store?.dbUrl ? user.store.dbLabel : null },
    images: { name: user.store?.cloudName ?? null, sharedName },
    ai,
    note: user.store?.note ?? "",
  };
}

export async function listAccounts(): Promise<AccountDto[]> {
  const [users, keys, shared] = await Promise.all([
    db.user.findMany({ where: { role: "user" }, select: memberSelect, orderBy: { id: "asc" } }),
    db.aiKey.findMany({ where: { ownerId: { not: null } }, select: { ownerId: true, isActive: true, status: true, cooldownUntil: true } }),
    sharedCloud(),
  ]);
  return users.map((u) => {
    const own = keys.filter((k) => k.ownerId === u.id);
    return toDto(u, { own: own.length, ready: own.filter((k) => keyState(k) === "ready").length }, shared?.cloudName ?? null);
  });
}

/** DB đang chứa sổ của tài khoản: DB riêng nếu có, không thì DB chung. */
async function ledgerClient(user: Member): Promise<{ url: string | null; client: PrismaClient }> {
  const url = user.store ? storeDbUrl(user.store) : null;
  return { url, client: url ? await openStoreDb(url, user) : db };
}

export async function getAccount(id: number): Promise<AccountDetail> {
  const user = await member(id);
  const [keys, shared] = await Promise.all([keysOf(id), sharedCloud()]);
  let usage: AccountDetail["usage"] = null;
  let usageError: string | null = null;
  try {
    const { client } = await ledgerClient(user);
    const where = { userId: id };
    const [wallets, transactions, photos, debts] = await Promise.all([
      client.wallet.count({ where }),
      client.transaction.count({ where }),
      client.transaction.count({ where: { ...where, attachmentUrl: { not: null } } }),
      client.debt.count({ where }),
    ]);
    usage = { wallets, transactions, photos, debts };
  } catch (error) {
    usageError = error instanceof AppError ? error.message : "Chưa đọc được sổ của tài khoản này";
  }
  const ai = { own: keys.length, ready: keys.filter((k) => k.state === "ready").length };
  return { ...toDto(user, ai, shared?.cloudName ?? null), keys, usage, usageError, cloudKey: user.store?.cloudKey ?? null };
}

/** Ghi nơi lưu của tài khoản. Không còn gì riêng (DB, Cloudinary, ghi chú) thì xóa dòng, tài khoản dùng toàn bộ thứ chung. */
async function saveStore(user: Member, adminId: number, patch: Partial<StoreFields>) {
  const current: StoreFields = user.store ?? { dbUrl: null, dbLabel: null, cloudName: null, cloudKey: null, cloudSecret: null, note: "" };
  const next: StoreFields = {
    dbUrl: current.dbUrl, dbLabel: current.dbLabel, cloudName: current.cloudName, cloudKey: current.cloudKey, cloudSecret: current.cloudSecret, note: current.note,
    ...patch,
  };
  if (!next.dbUrl && !next.cloudName && !next.note) {
    await db.userStore.deleteMany({ where: { userId: user.id } });
    return;
  }
  await db.userStore.upsert({ where: { userId: user.id }, create: { userId: user.id, createdById: adminId, ...next }, update: next });
}

/** Kho của một tài khoản hay một dòng gán trước, khi admin chọn "dùng kho có sẵn" thay vì dán link hay khóa. */
async function storeOf(ref: SameAs): Promise<Pick<UserStore, "dbUrl" | "cloudName" | "cloudKey" | "cloudSecret">> {
  const select = { dbUrl: true, cloudName: true, cloudKey: true, cloudSecret: true } as const;
  const row = ref.kind === "user"
    ? (await db.user.findUnique({ where: { id: ref.id }, select: { role: true, store: { select } } }))
    : { role: "user", store: await db.pendingStore.findUnique({ where: { id: ref.id }, select }) };
  if (!row || row.role === "admin") throw notFound("kho");
  return row.store ?? { dbUrl: null, cloudName: null, cloudKey: null, cloudSecret: null };
}

/**
 * Đổi DB chứa sổ của một tài khoản: DB chung sang DB riêng, DB riêng sang DB riêng khác, hoặc về DB chung.
 * Dựng bảng ở DB mới, chép sổ sang, đếm lại đủ mới xóa ở DB cũ, rồi mới ghi lựa chọn mới.
 * Ghi lựa chọn lỗi thì đưa sổ về chỗ cũ. leaveOld: không chép, tài khoản bắt đầu sổ mới, dữ liệu cũ để nguyên ở chỗ cũ.
 * Chuyển xong mà DB riêng cũ không còn ai dùng và không còn dòng dữ liệu nào thì xóa sạch DB đó và trả về kho cấp tự động
 * (recycled). Dọn lỗi thì chỉ ghi log: sổ đã sang chỗ mới, DB cũ để nguyên.
 */
export async function setDatabase(adminId: number, id: number, input: SetDatabaseInput): Promise<{ account: AccountDetail; moved: MoveSummary | null; recycled: boolean }> {
  const user = await member(id);
  // Chọn kho có sẵn: lấy link của nơi đang dùng kho đó. Nơi đó dùng DB chung thì là về DB chung.
  const target = input.sameAs ? storeDbUrl(await storeOf(input.sameAs)) : input.dbUrl || null;
  if (target) {
    checkDbUrl(target);
    if (sameDatabase(target, process.env.DATABASE_URL ?? "")) throw badRequest("Đây là DB chung trong .env. Muốn đưa sổ về DB chung thì bấm Về DB chung.", "dbUrl");
  }
  let currentUrl: string | null = null;
  try {
    currentUrl = user.store ? storeDbUrl(user.store) : null;
  } catch (error) {
    // Link cũ không giải mã được: chỉ cho đổi khi chấp nhận để dữ liệu cũ lại.
    if (!input.leaveOld) throw error;
  }
  const hasOwnDb = Boolean(user.store?.dbUrl);
  if (target ? currentUrl !== null && sameDatabase(currentUrl, target) : !hasOwnDb) {
    throw badRequest(target ? "Tài khoản này đang dùng đúng DB này rồi" : "Tài khoản này đang dùng DB chung rồi", target ? "dbUrl" : undefined);
  }

  let to: PrismaClient = db;
  if (target) {
    await ensureDatabase(target);
    try {
      to = await openStoreDb(target, user);
    } catch {
      forgetPrepared(target);
      await dropClient(target);
      throw badRequest("Chưa dựng được kho trong DB này. Kiểm tra link và quyền tạo bảng của tài khoản DB.", "dbUrl");
    }
  }

  let from: PrismaClient | null = null;
  let moved: MoveSummary | null = null;
  if (!input.leaveOld) {
    const source = currentUrl ? await openStoreDb(currentUrl, user) : db;
    from = source;
    moved = await moveLedger(user.id, source, to);
  } else if (!(await to.wallet.count({ where: { userId: user.id } }))) {
    // Bắt đầu sổ mới thì có sẵn ví tiền mặt như lúc đăng ký.
    await to.wallet.create({ data: { userId: user.id, name: "Tiền mặt", type: "cash" } });
  }
  try {
    await saveStore(user, adminId, { dbUrl: target ? seal(target) : null, dbLabel: target ? describeDb(target) : null });
  } catch (error) {
    const source = from;
    if (source && moved) await moveLedger(user.id, to, source).catch((back) => console.error("Chưa đưa được sổ về chỗ cũ:", back));
    throw error;
  }
  // Kiểm trước khi đóng kết nối cũ: sổ đã chép đi (không phải leaveOld) và DB cũ không còn dòng nào của ai.
  const oldEmpty = Boolean(currentUrl && from && moved) && (await ledgerEmpty(from!).catch(() => false));
  if (currentUrl) {
    forgetPrepared(currentUrl);
    await dropClient(currentUrl);
  }
  let recycled = false;
  if (currentUrl && oldEmpty) {
    try {
      recycled = await recycleDbIfEmpty(currentUrl);
    } catch (error) {
      console.error("Chưa dọn được DB cũ sau khi chuyển sổ:", error);
    }
  }
  return { account: await getAccount(id), moved, recycled };
}

/** DB không còn dòng sổ nào của ai (danh mục hệ thống không tính). Còn thì không được xóa, dù không còn ai trỏ tới. */
async function ledgerEmpty(client: PrismaClient) {
  const counts = await Promise.all([
    client.wallet.count(), client.transaction.count(), client.budget.count(), client.debt.count(), client.debtPayment.count(),
    client.savingsGoal.count(), client.category.count({ where: { userId: { not: null } } }),
  ]);
  return counts.every((n) => n === 0);
}

/**
 * Đổi Cloudinary lưu ảnh của một tài khoản: sang Cloudinary riêng, riêng khác, hoặc về Cloudinary chung.
 * Ảnh đang có được chép sang Cloudinary mới rồi mới xóa ở chỗ cũ (xem moveImages). Lỗi thì không đổi gì.
 */
export async function setImages(adminId: number, id: number, input: SetImagesInput): Promise<{ account: AccountDetail; images: ImageMoveSummary }> {
  const user = await member(id);
  const own = user.store ? storeCloud(user.store) : null;
  const shared = await sharedCloud();
  let next: CloudCreds | null = null;
  // Chọn kho có sẵn: dùng đúng Cloudinary (kèm khóa đã lưu) của nơi đang dùng nó. Nơi đó dùng Cloudinary chung thì là về chung.
  const picked = "sameAs" in input ? await storeOf(input.sameAs) : null;
  if ("shared" in input || (picked && !picked.cloudName)) {
    if (!user.store?.cloudName) throw badRequest("Tài khoản này đang dùng Cloudinary chung rồi");
  } else if (picked) {
    if (picked.cloudName === user.store?.cloudName) throw badRequest("Tài khoản này đang dùng đúng Cloudinary này rồi");
    const creds = storeCloud(picked);
    if (!creds) throw badRequest("Không đọc được khóa của Cloudinary này, có thể JWT_SECRET đã đổi. Chọn Cloudinary mới và nhập lại khóa.");
    next = await checkCloud(creds, own);
  } else if ("cloudName" in input) {
    next = await checkCloud(input, own);
  }
  const fields = next
    ? { cloudName: next.cloudName, cloudKey: next.apiKey, cloudSecret: seal(next.apiSecret) }
    : { cloudName: null, cloudKey: null, cloudSecret: null };
  const commit = () => saveStore(user, adminId, fields);
  const { client } = await ledgerClient(user);
  const target = next ?? shared;
  if (!target) {
    if (await client.transaction.count({ where: { userId: id, attachmentUrl: { not: null } } })) {
      throw badRequest("Chưa có Cloudinary chung để nhận ảnh. Nhập Cloudinary chung ở mục Khóa AI và ảnh trước.");
    }
    await commit();
    return { account: await getAccount(id), images: { moved: 0, kept: 0, leftBehind: 0 } };
  }
  const known = [own, shared].filter((c): c is CloudCreds => c !== null);
  const images = await moveImages(client, id, target, known, commit);
  return { account: await getAccount(id), images };
}

export async function setAccountNote(adminId: number, id: number, note: string) {
  await saveStore(await member(id), adminId, { note });
  return getAccount(id);
}

/** Thêm khóa vào nhóm khóa riêng của tài khoản. Từ khóa đầu tiên, tài khoản này chỉ dùng nhóm riêng. */
export async function addAccountKey(adminId: number, id: number, input: AddKeyInput) {
  await member(id);
  await addKey(adminId, input, id);
  return getAccount(id);
}
