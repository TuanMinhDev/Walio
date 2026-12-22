import { SignJWT } from "jose";
import { afterEach, describe, expect, it } from "vitest";
import { jwtSecretProblem, readToken, signToken } from "@/server/auth/token";

const SECRET = process.env.JWT_SECRET;
const later = () => new Date(Date.now() + 60_000);
const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

describe("JWT", () => {
  afterEach(() => {
    process.env.JWT_SECRET = SECRET;
  });

  it("ký rồi đọc lại đúng người và phiên bản", async () => {
    expect(await readToken(await signToken({ id: 5, tokenVersion: 2 }, later()))).toEqual({ id: 5, tokenVersion: 2 });
  });

  it("từ chối token bị sửa nội dung", async () => {
    const [head, , sig] = (await signToken({ id: 5, tokenVersion: 0 }, later())).split(".");
    const forged = b64({ sub: "1", ver: 0, iss: "so-thu-chi", exp: Math.floor(Date.now() / 1000) + 60 });
    expect(await readToken(`${head}.${forged}.${sig}`)).toBeNull();
  });

  it("từ chối token ký bằng khóa khác, hết hạn, không chữ ký, sai nơi phát", async () => {
    process.env.JWT_SECRET = "mot-khoa-khac-hoan-toan-0123456789abcdef";
    const otherKey = await signToken({ id: 5, tokenVersion: 0 }, later());
    process.env.JWT_SECRET = SECRET;
    expect(await readToken(otherKey)).toBeNull();

    expect(await readToken(await signToken({ id: 5, tokenVersion: 0 }, new Date(Date.now() - 1000)))).toBeNull();

    const unsigned = `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: "5", ver: 0, iss: "so-thu-chi" })}.`;
    expect(await readToken(unsigned)).toBeNull();

    const key = new TextEncoder().encode(SECRET);
    const wrongIssuer = await new SignJWT({ ver: 0 }).setProtectedHeader({ alg: "HS256" }).setSubject("5").setIssuer("noi-khac").setExpirationTime(later()).sign(key);
    expect(await readToken(wrongIssuer)).toBeNull();
    expect(await readToken("rac")).toBeNull();
  });

  it("báo rõ khi JWT_SECRET thiếu hoặc quá ngắn, không ký được", async () => {
    process.env.JWT_SECRET = "";
    expect(jwtSecretProblem()).toContain("Thiếu JWT_SECRET");
    await expect(signToken({ id: 1, tokenVersion: 0 }, later())).rejects.toThrow("Thiếu JWT_SECRET");
    process.env.JWT_SECRET = "ngan";
    expect(jwtSecretProblem()).toContain("ít nhất 32");
  });
});
