import { afterAll, describe, expect, it } from "vitest";
import { normalizePhone } from "@/lib/phone";
import { ageOn, avatarSet, avatarSrc, isBirthday } from "@/lib/profile";
import { setAvatar } from "@/server/auth/avatar";
import { loginSchema, profileSchema, registerSchema } from "@/server/auth/schema";
import { login, register, resetPassword, updateProfile } from "@/server/auth/service";
import { GRACE_MS, refreshSession, revokeSession, sessionIdOf, startSession } from "@/server/auth/sessions";
import { deviceNameOf, listPasskeys, removePasskey, verifyLogin } from "@/server/auth/passkeys";
import { readChallenge, readToken, signChallenge } from "@/server/auth/token";
import { db } from "@/server/db";
import { randomPhone, signUp } from "./helpers";

const made: number[] = [];
afterAll(() => db.user.deleteMany({ where: { id: { in: made } } }));
async function member(fields: Record<string, string> = {}) {
  const input = signUp(fields);
  const owner = await register(input);
  made.push(owner.id);
  return { ...owner, phone: input.phone };
}
// Ảnh JPEG nhỏ nhất đủ ba byte đầu để nhận ra loại ảnh.
const JPEG = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]).toString("base64")}`;

describe("số điện thoại, ngày sinh, ảnh đại diện", () => {
  it("chuẩn hóa số điện thoại", () => {
    expect(normalizePhone("+84 941 813 153")).toBe("0941813153");
    expect(normalizePhone("84941813153")).toBe("0941813153");
    expect(normalizePhone("0941.813.153")).toBe("0941813153");
  });

  it("tuổi, sinh nhật, ngày 29/2", () => {
    expect(ageOn("2000-12-24", "2026-12-23")).toBe(25);
    expect(ageOn("2000-12-23", "2026-12-23")).toBe(26);
    expect(isBirthday("1990-12-23", "2026-12-23")).toBe(true);
    expect(isBirthday("1990-12-24", "2026-12-23")).toBe(false);
    expect(isBirthday("2000-02-29", "2027-02-28")).toBe(true);
    expect(isBirthday("2000-02-29", "2028-02-28")).toBe(false);
    expect(isBirthday(null, "2026-12-23")).toBe(false);
  });

  it("bộ ảnh hợp tuổi và giới tính; tự tải thì dùng ảnh tải lên", () => {
    expect(avatarSet("2018-01-01", "female", "2026-12-23")).toContain("girl");
    expect(avatarSet("1960-01-01", "male", "2026-12-23")).toContain("old-man");
    expect(avatarSet("1990-01-01", "female", "2026-12-23")).toContain("woman-office");
    expect(avatarSrc({ birthday: null, gender: null, avatar: null }, "2026-12-23")).toBeNull();
    expect(avatarSrc({ birthday: null, gender: null, avatar: "upload:123" }, "2026-12-23")).toBe("/api/auth/avatar?v=123");
    expect(avatarSrc({ birthday: null, gender: null, avatar: "old-woman" }, "2026-12-23")).toBe("/avatars/old-woman.webp");
  });

  it("đăng ký: nhập lại mật khẩu phải khớp, ngày sinh không ở tương lai, email để trống được", () => {
    const base = { name: "A", phone: "0912345678", birthday: "1995-01-01", gender: "male", password: "mat-khau-dai", confirmPassword: "khac-nhau-roi" };
    expect(registerSchema.safeParse(base).error?.issues[0]).toMatchObject({ path: ["confirmPassword"], message: "Mật khẩu nhập lại chưa khớp" });
    expect(registerSchema.safeParse({ ...base, confirmPassword: base.password, birthday: "2999-01-01" }).success).toBe(false);
    expect(registerSchema.parse({ ...base, confirmPassword: base.password, email: "" })).toMatchObject({ email: null, avatar: null, avatarImage: null });
    expect(profileSchema.parse({ name: "A", phone: "", email: "", birthday: "", gender: "" })).toEqual({ name: "A", phone: null, email: null, birthday: null, gender: null });
  });

  it("đăng nhập bằng số điện thoại viết kiểu nào cũng được; không trùng số", async () => {
    const owner = await member({ name: "Số" });
    const spaced = `${owner.phone.slice(0, 4)} ${owner.phone.slice(4)}`;
    expect(await login(loginSchema.parse({ account: spaced, password: "mat-khau-dai" }))).toEqual({ id: owner.id, tokenVersion: 0 });
    await expect(register(signUp({ phone: owner.phone }))).rejects.toThrow("Số điện thoại này đã có tài khoản");
  });

  it("đăng ký kèm ảnh tự tải; đổi sang hình có sẵn thì xóa ảnh cũ", async () => {
    const owner = await member({ avatarImage: JPEG });
    const user = await db.user.findUniqueOrThrow({ where: { id: owner.id }, include: { avatarImage: true } });
    expect(user.avatar).toMatch(/^upload:\d+$/);
    expect(user.avatarImage?.mime).toBe("image/jpeg");
    expect(await setAvatar(owner.id, { preset: "woman" })).toEqual({ avatar: "woman" });
    expect(await db.userAvatar.count({ where: { userId: owner.id } })).toBe(0);
    await expect(setAvatar(owner.id, { image: "data:image/png;base64,AAAA" })).rejects.toThrow("định dạng");
  });

  it("hồ sơ: sửa được, không trùng số người khác, không bỏ hết cách đăng nhập", async () => {
    const a = await member();
    const b = await member();
    await updateProfile(a.id, { name: "Mới", phone: a.phone, email: null, birthday: "2001-03-04", gender: "female" });
    expect(await db.user.findUniqueOrThrow({ where: { id: a.id } })).toMatchObject({ name: "Mới", gender: "female" });
    await expect(updateProfile(a.id, { name: "Mới", phone: b.phone, email: null, birthday: null, gender: null })).rejects.toThrow("đã có tài khoản");
    await expect(updateProfile(a.id, { name: "Mới", phone: null, email: null, birthday: null, gender: null })).rejects.toThrow("Cần giữ");
  });
});

describe("refresh token", () => {
  it("làm mới thì đổi token; token vừa thay dùng lại trong ít giây chỉ được token truy cập", async () => {
    const owner = await member();
    const first = await startSession(owner);
    expect(await readToken(first.access)).toMatchObject({ id: owner.id, sid: sessionIdOf(first.refresh!) });
    const second = await refreshSession(first.refresh!);
    expect(second?.refresh).toBeTruthy();
    expect(second?.refresh).not.toBe(first.refresh);
    const parallel = await refreshSession(first.refresh!);
    expect(parallel).toMatchObject({ refresh: null });
    expect(await readToken(parallel!.access)).toMatchObject({ id: owner.id });
  });

  it("token cũ dùng lại sau thời gian chờ là bị lộ: đóng cả phiên", async () => {
    const owner = await member();
    const first = await startSession(owner);
    const second = await refreshSession(first.refresh!);
    const id = sessionIdOf(first.refresh!)!;
    await db.session.update({ where: { id }, data: { rotatedAt: new Date(Date.now() - GRACE_MS - 1000) } });
    expect(await refreshSession(first.refresh!)).toBeNull();
    expect(await refreshSession(second!.refresh!)).toBeNull();
  });

  it("hết hạn, đăng xuất, admin đặt lại mật khẩu đều làm refresh token mất hiệu lực", async () => {
    const owner = await member();
    const expired = await startSession(owner);
    await db.session.update({ where: { id: sessionIdOf(expired.refresh!)! }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await refreshSession(expired.refresh!)).toBeNull();

    const loggedOut = await startSession(owner);
    await revokeSession(sessionIdOf(loggedOut.refresh!)!);
    expect(await refreshSession(loggedOut.refresh!)).toBeNull();

    const other = await startSession(owner);
    await resetPassword(owner.id, "mat-khau-admin-dat");
    expect(await refreshSession(other.refresh!)).toBeNull();
    expect(await login({ account: owner.phone, password: "mat-khau-admin-dat" })).toEqual({ id: owner.id, tokenVersion: 1 });
    expect(await refreshSession("sai.sai")).toBeNull();
  });

  it("số điện thoại ngẫu nhiên đủ 10 số", () => {
    expect(randomPhone()).toMatch(/^09\d{8}$/);
  });
});

describe("đăng nhập bằng khuôn mặt", () => {
  it("thử thách ký sẵn chỉ dùng đúng mục đích, quá hạn là hỏng", async () => {
    const token = await signChallenge({ challenge: "abc", purpose: "register", userId: 7 }, new Date(Date.now() + 60_000));
    expect(await readChallenge(token, "register")).toEqual({ challenge: "abc", purpose: "register", userId: 7 });
    expect(await readChallenge(token, "login")).toBeNull();
    const old = await signChallenge({ challenge: "abc", purpose: "login" }, new Date(Date.now() - 1000));
    expect(await readChallenge(old, "login")).toBeNull();
    expect(await readChallenge(await signToken(), "login")).toBeNull();
  });

  it("tên máy, khóa lạ bị từ chối, chỉ xóa được khóa của mình", async () => {
    expect(deviceNameOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe("iPhone");
    expect(deviceNameOf("Mozilla/5.0 (Linux; Android 15)")).toBe("Điện thoại Android");
    const a = await member();
    const b = await member();
    await db.passkey.create({ data: { id: `khoa-${a.id}`, userId: a.id, publicKey: new Uint8Array([1, 2, 3]), deviceName: "iPhone" } });
    expect(await listPasskeys(a.id)).toMatchObject([{ id: `khoa-${a.id}`, deviceName: "iPhone", lastUsedAt: null }]);
    await expect(removePasskey(b.id, `khoa-${a.id}`)).rejects.toThrow("Không tìm thấy");
    const rp = { rpID: "localhost", origin: "http://localhost:3000" };
    const fake = { id: "khong-co", rawId: "khong-co", type: "public-key", response: {}, clientExtensionResults: {} } as never;
    await expect(verifyLogin(fake, "abc", rp)).rejects.toThrow("chưa gắn với tài khoản");
    await expect(verifyLogin({ ...(fake as object), id: `khoa-${a.id}` } as never, "abc", rp)).rejects.toThrow("Không xác thực được");
    await removePasskey(a.id, `khoa-${a.id}`);
    expect(await listPasskeys(a.id)).toEqual([]);
  });
});

/** Một JWT đăng nhập thường: không được nhận nhầm là thử thách passkey. */
const signToken = () => import("@/server/auth/token").then((m) => m.signToken({ id: 1, tokenVersion: 0 }, new Date(Date.now() + 60_000)));
