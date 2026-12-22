import { afterEach, describe, expect, it } from "vitest";
import { databaseUrl, dbConfig, localDbConfig } from "../src/server/db-config";

const ONLINE = "mysql://abc123.root:p%40ss%2Fw@gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000/so_thu_chi";

describe("cấu hình DB", () => {
  afterEach(() => {
    process.env.DATABASE_URL = "";
  });

  it("không có link thì dùng MySQL trên máy, không mã hóa", () => {
    expect(dbConfig()).toEqual(localDbConfig());
    expect(databaseUrl()).not.toContain("sslaccept");
  });

  it("có link thì lấy theo link, giải mã mật khẩu có ký tự lạ, bật mã hóa", () => {
    process.env.DATABASE_URL = ONLINE;
    const c = dbConfig();
    expect(c).toMatchObject({ host: "gateway01.ap-southeast-1.prod.aws.tidbcloud.com", port: 4000, user: "abc123.root", password: "p@ss/w", database: "so_thu_chi" });
    expect(c).toHaveProperty("ssl.rejectUnauthorized", true);
    expect(databaseUrl()).toBe(`${ONLINE}?sslaccept=strict`);
  });

  it("link về máy mình thì không bật mã hóa, thiếu tên database thì dùng tên mặc định", () => {
    process.env.DATABASE_URL = "mysql://u:p@127.0.0.1:3307";
    expect(dbConfig()).not.toHaveProperty("ssl");
    expect(dbConfig().database).toBe(localDbConfig().database);
  });

  it("link sai báo lỗi dễ hiểu", () => {
    process.env.DATABASE_URL = "khong phai link";
    expect(() => dbConfig()).toThrow("không phải một link hợp lệ");
    process.env.DATABASE_URL = "postgresql://u:p@host/db";
    expect(() => dbConfig()).toThrow("mysql://");
  });
});
