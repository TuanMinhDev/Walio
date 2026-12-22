import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/server/db";
import { newUser } from "./helpers";
import { withLedger } from "@/server/ledger/context";
import { ledgerFor } from "@/server/ledger/resolve";
import { aiUnavailableReason, askGemini } from "@/server/modules/ai/generate";
import { addKey, getAiSettings } from "@/server/modules/ai/keys";
import { classifyError, msUntilPacificMidnight } from "@/server/modules/ai/gemini";
import { voiceAiSchema } from "@/server/modules/smart-entry/schema";
import { hintOf, seal, unseal } from "@/server/secrets";

describe("mã hóa khóa bí mật", () => {
  it("mở lại đúng, chuỗi bị sửa thì trả null", () => {
    const sealed = seal("AIzaSy-khoa-that-dai-0123456789");
    expect(sealed.startsWith("v1.")).toBe(true);
    expect(sealed).not.toContain("khoa-that");
    expect(unseal(sealed)).toBe("AIzaSy-khoa-that-dai-0123456789");
    expect(unseal(`${sealed.slice(0, -4)}AAAA`)).toBeNull();
    expect(unseal("rac")).toBeNull();
    expect(hintOf("abcdef1234")).toBe("…1234");
  });
});

describe("xếp loại lỗi Gemini", () => {
  it("hết lượt theo ngày thì nghỉ tới nửa đêm giờ Mỹ, theo phút thì theo retryDelay", () => {
    const now = new Date("2026-12-22T10:00:00Z"); // 02:00 sáng giờ Los Angeles
    const daily = classifyError(429, { error: { status: "RESOURCE_EXHAUSTED", details: [{ violations: [{ quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier" }] }] } }, now);
    expect(daily.kind).toBe("quota");
    expect(daily.retryAfterMs).toBe(msUntilPacificMidnight(now) + 60_000);
    expect(msUntilPacificMidnight(now)).toBe(22 * 3600_000);
    const minute = classifyError(429, { error: { details: [{ retryDelay: "37s" }] } }, now);
    expect(minute.retryAfterMs).toBe(39_000);
    expect(classifyError(429, null).retryAfterMs).toBe(60_000);
  });

  it("khóa sai, model sai, quá tải, nội dung hỏng", () => {
    expect(classifyError(400, { error: { message: "API key not valid. Please pass a valid API key.", details: [{ reason: "API_KEY_INVALID" }] } }).kind).toBe("invalid");
    expect(classifyError(403, { error: { status: "PERMISSION_DENIED" } }).kind).toBe("invalid");
    expect(classifyError(404, { error: { message: "models/x is not found" } }).kind).toBe("model");
    expect(classifyError(503, { error: { status: "UNAVAILABLE" } }).kind).toBe("busy");
    expect(classifyError(400, { error: { message: "Unable to process input image" } }).kind).toBe("bad");
  });
});

describe("tự đổi khóa Gemini", () => {
  const answer = { transcript: "cà phê 30 nghìn", transactions: [{ type: "expense", amount: 30000, note: "Cà phê", categoryId: null, walletId: null, date: "2026-12-22" }] };
  const ok = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] }), { status: 200 });
  const quota = () => new Response(JSON.stringify({ error: { code: 429, status: "RESOURCE_EXHAUSTED", details: [{ retryDelay: "30s" }] } }), { status: 429 });
  const invalid = () => new Response(JSON.stringify({ error: { code: 400, message: "API key not valid", details: [{ reason: "API_KEY_INVALID" }] } }), { status: 400 });
  const ask = () => askGemini({ system: "x", parts: [{ text: "x" }], schema: {}, output: voiceAiSchema });
  const keyOf = (init?: RequestInit) => new Headers(init?.headers).get("x-goog-api-key");

  beforeAll(() => db.aiKey.deleteMany());
  afterEach(async () => {
    vi.unstubAllGlobals();
    await db.aiKey.deleteMany();
  });
  afterAll(() => db.aiKey.deleteMany());

  it("khóa đầu hết lượt thì nghỉ và dùng khóa sau, khóa sai thì đánh dấu", async () => {
    const [bad, tired, good] = await Promise.all(
      ["khoa-sai-0000000000000000", "khoa-het-luot-000000000000", "khoa-con-luot-000000000000"].map((key, i) =>
        db.aiKey.create({ data: { label: `K${i}`, secret: seal(key), hint: hintOf(key) } }),
      ),
    );
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const key = keyOf(init);
      return key?.startsWith("khoa-sai") ? invalid() : key?.startsWith("khoa-het") ? quota() : ok();
    });
    vi.stubGlobal("fetch", fetchMock);

    expect((await ask()).transactions[0].amount).toBe(30000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const rows = await db.aiKey.findMany({ orderBy: { id: "asc" } });
    expect(rows.find((r) => r.id === bad.id)).toMatchObject({ status: "invalid" });
    const rested = rows.find((r) => r.id === tired.id)!;
    expect(rested.status).toBe("exhausted");
    expect(rested.cooldownUntil!.getTime()).toBeGreaterThan(Date.now() + 25_000);
    expect(rows.find((r) => r.id === good.id)).toMatchObject({ status: "ok", useCount: 1 });

    // Lần sau đi thẳng tới khóa còn lượt.
    fetchMock.mockClear();
    await ask();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(keyOf(fetchMock.mock.calls[0][1])).toBe("khoa-con-luot-000000000000");
  });

  it("mọi khóa hết lượt thì báo thời gian thử lại", async () => {
    await db.aiKey.create({ data: { label: "K", secret: seal("khoa-het-luot-000000000000"), hint: "…0000" } });
    vi.stubGlobal("fetch", vi.fn(async () => quota()));
    await expect(ask()).rejects.toThrow("hết lượt");
    expect(await aiUnavailableReason()).toMatch(/thử lại sau khoảng 1 phút/);
  });

  it("chưa có khóa nào", async () => {
    await expect(ask()).rejects.toThrow("chưa nhập khóa Gemini");
  });

  it("tài khoản có nhóm khóa riêng: chỉ dùng nhóm đó, hết thì dừng, không dùng sang khóa chung", async () => {
    const user = await newUser();
    const owner = { id: user.id, email: null, name: "Test", timezone: user.timezone, currency: "VND" };
    await db.aiKey.create({ data: { label: "Chung", secret: seal("khoa-con-luot-000000000000"), hint: "…0000" } });
    expect((await ledgerFor(owner)).keyOwner).toBeNull();
    await db.aiKey.create({ data: { label: "Riêng", secret: seal("khoa-het-luot-rieng-000000"), hint: "…0000", ownerId: user.id } });
    const ledger = await ledgerFor(owner);
    expect(ledger.keyOwner).toBe(user.id);

    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => (keyOf(init)?.startsWith("khoa-het") ? quota() : ok()));
    vi.stubGlobal("fetch", fetchMock);
    await withLedger(ledger, async () => {
      await expect(ask()).rejects.toThrow("Các khóa Gemini riêng của bạn đều đang hết lượt");
      expect(await aiUnavailableReason()).toMatch(/riêng của bạn đều đang hết lượt/);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(keyOf(fetchMock.mock.calls[0][1])).toBe("khoa-het-luot-rieng-000000");
    // Người khác không có khóa riêng vẫn dùng khóa chung bình thường.
    expect((await ask()).transactions[0].amount).toBe(30000);
  });

  it("thêm khóa riêng: kiểm với Gemini, không trùng khóa ở nhóm khác, không gán cho admin", async () => {
    const admin = await newUser("admin");
    const user = await newUser();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ models: [] }), { status: 200 })));
    await addKey(admin.id, { label: "", key: "khoa-rieng-cua-an-000000000" }, user.id);
    const [row] = await db.aiKey.findMany({ where: { ownerId: user.id } });
    expect(row).toMatchObject({ label: "Khóa 1", ownerId: user.id });
    await expect(addKey(admin.id, { label: "", key: "khoa-rieng-cua-an-000000000" })).rejects.toThrow("đã có trong nhóm");
    await expect(addKey(admin.id, { label: "", key: "khoa-khac-0000000000000000" }, admin.id)).rejects.toThrow("không dùng AI");
    expect((await getAiSettings()).keys).toHaveLength(0);
  });
});
