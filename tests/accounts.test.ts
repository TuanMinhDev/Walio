import { randomUUID } from "node:crypto";
import { createConnection } from "mariadb";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { newUser, randomPhone, signUp } from "./helpers";
import { register } from "@/server/auth/service";
import { db } from "@/server/db";
import { parseDbUrl } from "@/server/db-config";
import { clientFor, dropClient, sameDatabase } from "@/server/ledger/clients";
import { withLedger } from "@/server/ledger/context";
import { ledgerFor } from "@/server/ledger/resolve";
import { seal, unseal } from "@/server/secrets";
import { getAccount, listAccounts, setDatabase, setImages } from "@/server/modules/accounts/service";
import { addPendingStore, listPendingStores, removePendingStore } from "@/server/modules/accounts/pending";
import { getBudgetMonth, saveBudgetMonth } from "@/server/modules/budgets/service";
import { createCategory } from "@/server/modules/categories/service";
import { addDebtPayment, createDebt, listDebts } from "@/server/modules/debts/service";
import { addGoalEntry, createGoal, listGoals } from "@/server/modules/goals/service";
import { createTransaction, createTransactions, listTransactions } from "@/server/modules/transactions/service";
import { walletRepo } from "@/server/modules/wallets/repo";
import { listWallets } from "@/server/modules/wallets/service";

/** Hai kho riêng thử nghiệm: hai database nữa trên cùng máy chủ test, xóa khi xong. */
const dbNamed = (suffix: string) => {
  const url = new URL(process.env.DATABASE_URL!);
  url.pathname = `${url.pathname}${suffix}`;
  return url.toString();
};
const KHO_A = dbNamed("_kho");
const KHO_B = dbNamed("_kho2");
const SLOW = 240_000;
const accounts: number[] = [];

async function newMember(name = "Kho") {
  const email = `${randomUUID()}@test.local`;
  const owner = await register(signUp({ name, email }));
  accounts.push(owner.id);
  return { ...owner, email, username: null, name, timezone: "Asia/Ho_Chi_Minh", currency: "VND" };
}

/** Dòng kho tự cấp trỏ tới một DB thử (do dọn DB cũ tạo ra): lấy ra rồi xóa, để người đăng ký sau trong test không nhận nhầm DB thử. */
async function takePoolRows(url: string) {
  const rows = (await db.storagePool.findMany()).filter((r) => sameDatabase(unseal(r.dbUrl) ?? "", url));
  await db.storagePool.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } });
  return rows;
}

afterEach(() => vi.unstubAllGlobals());
afterAll(async () => {
  // Giao dịch và khoản nợ chặn xóa danh mục và ví, nên xóa trước rồi mới xóa tài khoản (kho riêng đi theo tài khoản).
  await db.debt.deleteMany({ where: { userId: { in: accounts } } });
  await db.transaction.deleteMany({ where: { userId: { in: accounts } } });
  await db.user.deleteMany({ where: { id: { in: accounts } } });
  for (const url of [KHO_A, KHO_B]) {
    await takePoolRows(url);
    await dropClient(url);
    const { database, ...server } = parseDbUrl(url);
    const conn = await createConnection({ ...server, allowPublicKeyRetrieval: true });
    await conn.query(`DROP DATABASE IF EXISTS \`${database}\``);
    await conn.end();
  }
}, SLOW);

describe("kho theo tài khoản", () => {
  it("không nhận DB chung hay link lạ, không gán kho cho admin", async () => {
    const admin = await newUser("admin");
    const user = await newMember();
    await expect(setDatabase(admin.id, user.id, { dbUrl: process.env.DATABASE_URL!, leaveOld: false })).rejects.toThrow("DB chung");
    await expect(setDatabase(admin.id, user.id, { dbUrl: "postgres://x", leaveOld: false })).rejects.toThrow("mysql://");
    await expect(setDatabase(admin.id, user.id, { dbUrl: "", leaveOld: false })).rejects.toThrow("đang dùng DB chung rồi");
    await expect(setDatabase(admin.id, admin.id, { dbUrl: KHO_A, leaveOld: false })).rejects.toThrow("Không tìm thấy tài khoản");
    const list = await listAccounts();
    expect(list.some((a) => a.id === user.id && a.db.label === null && a.ai.own === 0)).toBe(true);
    expect(list.some((a) => a.id === admin.id)).toBe(false);
  });

  it("DB chung → kho A → kho B → DB chung: sổ, danh mục riêng, ngân sách, khoản nợ, mục tiêu đi theo, số dư không đổi", async () => {
    const admin = await newUser("admin");
    const user = await newMember();
    const [wallet] = await walletRepo.list(user.id);
    const food = (await db.category.findFirst({ where: { userId: null, type: "expense" } }))!.id;
    const input = { type: "expense" as const, amount: 50_000, date: "2026-12-01", note: "Trước khi gán", walletId: wallet.id, categoryId: food };
    await createTransaction(user, input);
    const own = (await createCategory(user.id, { name: "Riêng của tôi", type: "expense", icon: "gift" })).id;
    await createTransaction(user, { ...input, categoryId: own, note: "Danh mục riêng" });
    // Danh mục phụ riêng nằm dưới danh mục riêng (phải nối vào id mới) và dưới danh mục mặc định (giữ id).
    const ownSub = (await createCategory(user.id, { name: "Phụ riêng", type: "expense", icon: "tag", parentId: own })).id;
    await createCategory(user.id, { name: "Phụ của mặc định", type: "expense", icon: "coffee", parentId: food });
    await createTransaction(user, { ...input, categoryId: ownSub, note: "Danh mục phụ riêng" });
    await saveBudgetMonth(user.id, { month: "2026-12", total: null, items: [{ categoryId: own, limit: 100_000 }] });
    // Cho vay 30.000 từ ví, đã thu lại 10.000 vào ví.
    const lent = await createDebt(user, { direction: "lent", person: "Hải", amount: 30_000, startDate: "2026-12-01", dueDate: null, walletId: wallet.id, note: "" });
    await addDebtPayment(user, lent.id, { amount: 10_000, date: "2026-12-02", walletId: wallet.id, note: "" });
    // Mục tiêu đã mua: khoản chi lúc mua trỏ tới mục tiêu, sang kho mới phải trỏ đúng mục tiêu mới.
    const goal = await createGoal(user, { name: "Tai nghe", icon: "headphone", target: 300_000, start: 0, deadline: null, walletId: wallet.id, note: "" });
    await addGoalEntry(user, goal.id, { kind: "purchase", amount: 20_000, date: "2026-12-03", walletId: wallet.id, categoryId: food, note: "" });
    const balanceBefore = (await listWallets(user.id))[0].balance;

    const toA = await setDatabase(admin.id, user.id, { dbUrl: KHO_A, leaveOld: false });
    expect(toA.recycled).toBe(false);
    expect(toA.moved).toMatchObject({ wallets: 1, categories: 3, transactions: 4, budgets: 1, debts: 1, goals: 1 });
    expect(toA.account.db.label).toContain("_kho");
    expect(toA.account.usage).toMatchObject({ wallets: 1, transactions: 4, debts: 1 });
    expect(await db.savingsGoal.count({ where: { userId: user.id } })).toBe(0);
    expect(await db.transaction.count({ where: { userId: user.id } })).toBe(0);
    expect(await db.debt.count({ where: { userId: user.id } })).toBe(0);

    const inA = await ledgerFor(user);
    expect(inA.storeId).not.toBeNull();
    await withLedger(inA, async () => {
      // Sang kho mới, ví được cấp id mới; khoản nợ vẫn gắn đúng ví nên số dư không đổi.
      const [movedWallet] = await walletRepo.list(user.id);
      expect(movedWallet.name).toBe(wallet.name);
      const [debt] = (await listDebts(user)).items;
      expect(debt).toMatchObject({ person: "Hải", remaining: 20_000, wallet: { id: movedWallet.id } });
      expect(debt.payments[0].wallet?.id).toBe(movedWallet.id);
      expect((await listWallets(user.id))[0].balance).toBe(balanceBefore);
      const [movedGoal] = (await listGoals(user)).items;
      expect(movedGoal).toMatchObject({ name: "Tai nghe", wallet: { id: movedWallet.id }, purchase: { amount: 20_000 } });
      expect(movedGoal.entries).toHaveLength(1);
      await createTransaction(user, { ...input, walletId: movedWallet.id, note: "Ở kho A" });
    });

    await expect(setDatabase(admin.id, user.id, { dbUrl: KHO_A, leaveOld: false })).rejects.toThrow("đúng DB này rồi");
    const toB = await setDatabase(admin.id, user.id, { dbUrl: KHO_B, leaveOld: false });
    expect(toB.moved).toMatchObject({ wallets: 1, transactions: 5, debts: 1, goals: 1 });
    expect(await clientFor(KHO_A).transaction.count({ where: { userId: user.id } })).toBe(0);
    expect(await clientFor(KHO_A).savingsGoal.count({ where: { userId: user.id } })).toBe(0);
    expect(await clientFor(KHO_B).transaction.count({ where: { userId: user.id } })).toBe(5);
    // Kho A không còn ai và không còn dòng nào: đã xóa sạch, dựng lại, trả về kho tự cấp (còn trống).
    expect(toB.recycled).toBe(true);
    const freed = await takePoolRows(KHO_A);
    expect(freed.map((r) => r.assignedUserId)).toEqual([null]);
    expect(await clientFor(KHO_A).wallet.count()).toBe(0);
    expect(await clientFor(KHO_A).category.count({ where: { userId: null } })).toBeGreaterThan(0);

    const back = await setDatabase(admin.id, user.id, { dbUrl: "", leaveOld: false });
    expect(back.moved).toMatchObject({ wallets: 1, categories: 3, transactions: 5, budgets: 1, debts: 1, goals: 1 });
    expect(back.recycled).toBe(true);
    expect(await takePoolRows(KHO_B)).toHaveLength(1);
    expect(back.account.db.label).toBeNull();
    expect((await ledgerFor(user)).storeId).toBeNull();
    expect(await db.userStore.count({ where: { userId: user.id } })).toBe(0);
    const page = await listTransactions(user.id, { limit: 40 });
    expect(page.items.map((t) => t.note).sort()).toEqual(["Danh mục phụ riêng", "Danh mục riêng", "Mua Tai nghe", "Trước khi gán", "Ở kho A"]);
    const mine = await db.category.findMany({ where: { userId: user.id }, select: { id: true, name: true, parentId: true } });
    const ownNow = mine.find((c) => c.name === "Riêng của tôi")!;
    expect(mine.find((c) => c.name === "Phụ riêng")?.parentId).toBe(ownNow.id);
    expect(mine.find((c) => c.name === "Phụ của mặc định")?.parentId).toBe(food);
    expect(page.items.find((t) => t.note === "Danh mục phụ riêng")?.category).toMatchObject({ name: "Phụ riêng", parent: { id: ownNow.id, name: "Riêng của tôi" } });
    expect(page.items.find((t) => t.note === "Mua Tai nghe")?.goal).toMatchObject({ name: "Tai nghe", kind: "purchase" });
    expect((await listDebts(user)).items[0]).toMatchObject({ person: "Hải", paid: 10_000, remaining: 20_000 });
    expect((await listWallets(user.id))[0].balance).toBe(balanceBefore - 50_000);
    // Ngân sách vẫn trỏ đúng danh mục riêng sau ba lần chuyển, tiền chi gồm cả danh mục phụ.
    const budget = await getBudgetMonth(user.id, "2026-12", "2026-12-22");
    expect(budget.items.find((i) => i.name === "Riêng của tôi")).toMatchObject({ limit: 100_000, spent: 100_000 });
  }, 2 * SLOW); // hai lần dọn DB cũ, mỗi lần dựng lại cả bảng trên TiDB ở xa

  it("tài khoản chỉ có số điện thoại cũng gán được; leaveOld bắt đầu sổ mới, sổ cũ để nguyên", async () => {
    const admin = await newUser("admin");
    const phone = randomPhone();
    const owner = await register(signUp({ name: "Không email", phone }));
    accounts.push(owner.id);
    expect(await db.wallet.count({ where: { userId: owner.id } })).toBe(1);
    const fresh = await setDatabase(admin.id, owner.id, { dbUrl: KHO_A, leaveOld: true });
    expect(fresh.moved).toBeNull();
    expect(fresh.account.usage).toMatchObject({ wallets: 1, transactions: 0 });
    expect(await db.wallet.count({ where: { userId: owner.id } })).toBe(1);
    expect((await listAccounts()).find((a) => a.id === owner.id)).toMatchObject({ phone, email: null, gender: "male", birthday: "1995-05-20" });
  }, SLOW);

  it("chọn DB có sẵn của người khác: sổ sang đúng DB đó; người đó ở DB chung thì là về DB chung; không lấy kho của admin", async () => {
    const admin = await newUser("admin");
    const owner = await newMember("Chủ kho");
    await setDatabase(admin.id, owner.id, { dbUrl: KHO_B, leaveOld: true });
    const guest = await newMember("Ở nhờ");
    const shared = await newMember("Ở chung");
    const moved = await setDatabase(admin.id, guest.id, { dbUrl: "", sameAs: { kind: "user", id: owner.id }, leaveOld: false });
    expect(moved.account.db.label).toBe((await getAccount(owner.id)).db.label);
    expect(moved.moved).toMatchObject({ wallets: 1 });
    expect(moved.account.usage).toMatchObject({ wallets: 1 });
    expect(await db.wallet.count({ where: { userId: guest.id } })).toBe(0);
    // Hai người cùng một DB riêng: sổ vẫn tách riêng.
    expect((await getAccount(owner.id)).usage).toMatchObject({ wallets: 1 });
    await expect(setDatabase(admin.id, guest.id, { dbUrl: "", sameAs: { kind: "user", id: owner.id }, leaveOld: false })).rejects.toThrow("đúng DB này");
    await expect(setDatabase(admin.id, guest.id, { dbUrl: "", sameAs: { kind: "user", id: admin.id }, leaveOld: false })).rejects.toThrow();
    const back = await setDatabase(admin.id, guest.id, { dbUrl: "", sameAs: { kind: "user", id: shared.id }, leaveOld: false });
    expect(back.account.db.label).toBeNull();
    expect(await db.wallet.count({ where: { userId: guest.id } })).toBe(1);
    // Kho B còn Chủ kho nên không dọn.
    expect(back.recycled).toBe(false);
    // Chủ kho đi mà bỏ lại sổ cũ (leaveOld): DB không còn ai trỏ tới nhưng còn dữ liệu, vẫn giữ nguyên.
    const out = await setDatabase(admin.id, owner.id, { dbUrl: "", leaveOld: true });
    expect(out.recycled).toBe(false);
    expect(await clientFor(KHO_B).wallet.count({ where: { userId: owner.id } })).toBe(1);
    expect(await takePoolRows(KHO_B)).toHaveLength(0);
  }, SLOW);
});

describe("chuyển ảnh sang Cloudinary khác", () => {
  const OLD = { cloudName: "cu", apiKey: "111", apiSecret: "bi-mat-cu" };
  const oldUrl = (n: string) => `https://res.cloudinary.com/cu/image/upload/v1/so-thu-chi/anh/u1/${n}.jpg`;

  /** Giả Cloudinary: kiểm khóa luôn đúng, tải lên trả link ở cloud "moi" (lỗi ở lần thứ failAt), xóa luôn được. */
  function fakeCloudinary(failAt = 0) {
    const calls: { url: string; file?: string; folder?: string }[] = [];
    let uploads = 0;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      const form = init?.body instanceof FormData ? init.body : null;
      calls.push({ url, file: form?.get("file")?.toString(), folder: form?.get("folder")?.toString() });
      const json = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
      if (url.endsWith("/ping")) return json({ status: "ok" });
      if (url.endsWith("/image/upload")) {
        uploads++;
        if (uploads === failAt) return json({ error: { message: "Resource not found" } }, 404);
        return json({ secure_url: `https://res.cloudinary.com/moi/image/upload/v2/${form?.get("folder")}/moi${uploads}.jpg` });
      }
      return json({ result: "ok" });
    }));
    return calls;
  }

  async function withPhotos() {
    const admin = await newUser("admin");
    const user = await newMember("Ảnh");
    const [wallet] = await walletRepo.list(user.id);
    const food = (await db.category.findFirst({ where: { userId: null, type: "expense" } }))!.id;
    const base = { type: "expense" as const, amount: 10_000, date: "2026-12-01", note: "", walletId: wallet.id, categoryId: food };
    await createTransactions(user, [base], { attachmentUrl: oldUrl("a") });
    await createTransactions(user, [base], { attachmentUrl: oldUrl("b") });
    await createTransactions(user, [base], { attachmentUrl: "https://example.com/khac.jpg" });
    // Ảnh đang ở Cloudinary riêng "cu" của tài khoản.
    await db.userStore.create({ data: { userId: user.id, cloudName: OLD.cloudName, cloudKey: OLD.apiKey, cloudSecret: seal(OLD.apiSecret), createdById: admin.id } });
    return { admin, user };
  }
  const urlsOf = async (userId: number) => (await db.transaction.findMany({ where: { userId }, select: { attachmentUrl: true }, orderBy: { id: "asc" } })).map((t) => t.attachmentUrl);

  it("chép hết sang Cloudinary mới, sửa link, xóa ảnh cũ, ảnh không phải Cloudinary giữ nguyên", async () => {
    const { admin, user } = await withPhotos();
    const calls = fakeCloudinary();
    const { account, images } = await setImages(admin.id, user.id, { cloudName: "moi", apiKey: "222", apiSecret: "bi-mat-moi" });
    expect(images).toEqual({ moved: 2, kept: 1, leftBehind: 0 });
    expect(account.images.name).toBe("moi");
    const urls = await urlsOf(user.id);
    expect(urls.filter((u) => u?.includes("/moi/"))).toHaveLength(2);
    expect(urls).toContain("https://example.com/khac.jpg");
    expect(calls.filter((c) => c.url.endsWith("/moi/image/upload")).map((c) => c.file).sort()).toEqual([oldUrl("a"), oldUrl("b")]);
    expect(calls.find((c) => c.url.endsWith("/image/upload"))?.folder).toBe("so-thu-chi/anh/u1");
    expect(calls.filter((c) => c.url.endsWith("/cu/image/destroy"))).toHaveLength(2);
  });

  it("chọn Cloudinary có sẵn của người khác: dùng khóa đã lưu, trình duyệt không phải gửi khóa", async () => {
    const { admin, user } = await withPhotos();
    const other = await newMember("Có sẵn");
    await db.userStore.create({ data: { userId: other.id, cloudName: "moi", cloudKey: "222", cloudSecret: seal("bi-mat-moi"), createdById: admin.id } });
    const calls = fakeCloudinary();
    const { account, images } = await setImages(admin.id, user.id, { sameAs: { kind: "user", id: other.id } });
    expect(images).toMatchObject({ moved: 2, kept: 1 });
    expect(account.images.name).toBe("moi");
    expect(account.cloudKey).toBe("222");
    expect(calls.some((c) => c.url.includes("/moi/") && c.url.endsWith("/ping"))).toBe(true);
    await expect(setImages(admin.id, user.id, { sameAs: { kind: "user", id: other.id } })).rejects.toThrow("đúng Cloudinary này");
  });

  it("một ảnh chép lỗi thì xóa bản đã chép, link và Cloudinary cũ giữ nguyên", async () => {
    const { admin, user } = await withPhotos();
    const before = await urlsOf(user.id);
    const calls = fakeCloudinary(2);
    await expect(setImages(admin.id, user.id, { cloudName: "moi", apiKey: "222", apiSecret: "bi-mat-moi" })).rejects.toThrow("Ảnh vẫn ở chỗ cũ");
    expect(await urlsOf(user.id)).toEqual(before);
    expect((await getAccount(user.id)).images.name).toBe("cu");
    expect(calls.filter((c) => c.url.endsWith("/moi/image/destroy"))).toHaveLength(1);
    expect(calls.filter((c) => c.url.endsWith("/cu/image/destroy"))).toHaveLength(0);
  });
});

describe("gán kho trước khi đăng ký", () => {
  const pending = (over: object = {}) => ({ account: "", dbUrl: "", cloudName: "", apiKey: "", apiSecret: "", note: "", ...over });
  const made: string[] = [];
  afterAll(async () => {
    await db.pendingStore.deleteMany({ where: { account: { in: made } } });
  });
  const fresh = (account: string) => (made.push(account), account);

  it("từ chối người đã đăng ký, DB chung, tên sai, dòng không gán gì và gán trùng", async () => {
    const admin = await newUser("admin");
    const member = await newMember();
    await expect(addPendingStore(admin.id, pending({ account: member.email, dbUrl: KHO_A }))).rejects.toThrow("đã đăng ký rồi");
    const account = fresh(`${randomUUID()}@test.local`);
    await expect(addPendingStore(admin.id, pending({ account, dbUrl: process.env.DATABASE_URL! }))).rejects.toThrow("DB chung");
    await expect(addPendingStore(admin.id, pending({ account, dbUrl: "postgres://x" }))).rejects.toThrow("mysql://");
    await expect(addPendingStore(admin.id, pending({ account }))).rejects.toThrow("Nhập link DB riêng hoặc Cloudinary riêng");
    await expect(addPendingStore(admin.id, pending({ account: "Tên Có Dấu", dbUrl: KHO_A }))).rejects.toThrow("Tên đăng nhập chỉ gồm");
    await expect(addPendingStore(admin.id, pending({ account: "sai@", dbUrl: KHO_A }))).rejects.toThrow("Email chưa đúng");
    expect(await db.pendingStore.count({ where: { account } })).toBe(0);
  }, SLOW);

  it("email gán trước DB riêng: đăng ký xong ví đầu tiên nằm ở DB riêng, dòng gán trước biến mất", async () => {
    const admin = await newUser("admin");
    const email = fresh(`${randomUUID()}@test.local`);
    // Admin gõ chữ hoa, người dùng đăng ký chữ thường vẫn khớp.
    const row = await addPendingStore(admin.id, pending({ account: email.toUpperCase(), dbUrl: KHO_A, note: "Khách mới" }));
    expect(row).toMatchObject({ account: email, cloudName: null, note: "Khách mới" });
    expect(row.dbLabel).toContain("_kho");
    await expect(addPendingStore(admin.id, pending({ account: email, dbUrl: KHO_B }))).rejects.toThrow("Đã gán trước");
    expect((await listPendingStores()).some((p) => p.account === email)).toBe(true);

    const owner = await register(signUp({ name: "Gán trước", email }));
    accounts.push(owner.id);
    expect(await db.wallet.count({ where: { userId: owner.id } })).toBe(0);
    expect(await clientFor(KHO_A).wallet.count({ where: { userId: owner.id } })).toBe(1);
    expect(await db.pendingStore.count({ where: { account: email } })).toBe(0);
    const user = { ...owner, email, username: null, name: "Gán trước", timezone: "Asia/Ho_Chi_Minh", currency: "VND" };
    expect((await ledgerFor(user)).storeId).not.toBeNull();
    const account = await getAccount(owner.id);
    expect(account).toMatchObject({ note: "Khách mới", usage: { wallets: 1 } });
    expect(account.db.label).toContain("_kho");
  }, SLOW);

  it("số điện thoại gán trước Cloudinary riêng: sổ ở DB chung, ảnh dùng Cloudinary riêng", async () => {
    const admin = await newUser("admin");
    const phone = fresh(randomPhone());
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ status: "ok" }), { status: 200, headers: { "Content-Type": "application/json" } })));
    // Admin gõ số có dấu cách vẫn khớp với số người dùng đăng ký.
    await addPendingStore(admin.id, pending({ account: `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}`, cloudName: "rieng", apiKey: "123", apiSecret: "bi-mat" }));
    const owner = await register(signUp({ name: "Ảnh riêng", phone }));
    accounts.push(owner.id);
    expect(await db.wallet.count({ where: { userId: owner.id } })).toBe(1);
    const ledger = await ledgerFor({ ...owner, email: null, name: "Ảnh riêng", timezone: "Asia/Ho_Chi_Minh", currency: "VND" });
    expect(ledger.storeId).toBeNull();
    expect(ledger.cloud).toEqual({ cloudName: "rieng", apiKey: "123", apiSecret: "bi-mat" });
  }, SLOW);

  it("bỏ gán trước thì người đó đăng ký vào DB chung; người không được gán không bị ảnh hưởng", async () => {
    const admin = await newUser("admin");
    const email = fresh(`${randomUUID()}@test.local`);
    const row = await addPendingStore(admin.id, pending({ account: email, dbUrl: KHO_A }));
    await removePendingStore(row.id);
    await expect(removePendingStore(row.id)).rejects.toThrow("Không tìm thấy");
    const owner = await register(signUp({ name: "Chung", email }));
    accounts.push(owner.id);
    expect(await db.wallet.count({ where: { userId: owner.id } })).toBe(1);
    expect(await db.userStore.count({ where: { userId: owner.id } })).toBe(0);
  }, SLOW);
});
