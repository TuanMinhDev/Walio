import { afterEach, describe, expect, it } from "vitest";
import { databaseUrl, dbConfig } from "../src/server/db-config";

const ONLINE = "mysql://abc123.root:p%40ss%2Fw@gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000/so_thu_chi";
const TEST_LINK = process.env.DATABASE_URL;

describe("cấu hình DB", () => {
  afterEach(() => {
    process.env.DATABASE_URL = TEST_LINK;
  });

  it("test luôn chạy trên database có đuôi _test", () => {
    expect(dbConfig().database).toMatch(/_test$/);
  });

  it("đọc link, giải mã mật khẩu có ký tự lạ, bật mã hóa cho DB online", () => {
    process.env.DATABASE_URL = ONLINE;
    const c = dbConfig();
    expect(c).toMatchObject({ host: "gateway01.ap-southeast-1.prod.aws.tidbcloud.com", port: 4000, user: "abc123.root", password: "p@ss/w", database: "so_thu_chi" });
    expect(c).toHaveProperty("ssl.rejectUnauthorized", true);
    expect(databaseUrl()).toBe(`${ONLINE}?sslaccept=strict`);
  });

  it("link về máy mình thì không bật mã hóa, thiếu tên database thì dùng so_thu_chi", () => {
    process.env.DATABASE_URL = "mysql://u:p@127.0.0.1:3306";
    expect(dbConfig()).not.toHaveProperty("ssl");
    expect(dbConfig().database).toBe("so_thu_chi");
  });

  it("thiếu link hoặc link sai thì báo lỗi dễ hiểu", () => {
    process.env.DATABASE_URL = "";
    expect(() => dbConfig()).toThrow("Thiếu DATABASE_URL");
    process.env.DATABASE_URL = "khong phai link";
    expect(() => dbConfig()).toThrow("không phải một link hợp lệ");
    process.env.DATABASE_URL = "postgresql://u:p@host/db";
    expect(() => dbConfig()).toThrow("mysql://");
  });
});
