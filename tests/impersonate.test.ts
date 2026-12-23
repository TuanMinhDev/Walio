import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { refreshSession, startSession } from "@/server/auth/sessions";
import { readToken } from "@/server/auth/token";
import { newUser } from "./helpers";

/** Admin "xem app như người dùng": phiên mang id người dùng nhưng có dấu id admin, giữ qua mỗi lần làm mới. */
describe("admin xem app như người dùng", () => {
  it("token truy cập mang id người dùng kèm dấu admin, và dấu đó còn sau khi làm mới", async () => {
    const [admin, member] = await Promise.all([newUser("admin"), newUser("user")]);
    const issued = await startSession({ id: member.id, tokenVersion: 0 }, "test", admin.id);

    const claim = await readToken(issued.access);
    expect(claim).toMatchObject({ id: member.id, imp: admin.id });

    const sid = issued.refresh!.split(".")[0];
    expect((await db.session.findUnique({ where: { id: sid } }))?.impersonatedById).toBe(admin.id);

    const again = await refreshSession(issued.refresh!);
    expect((await readToken(again!.access))?.imp).toBe(admin.id);
  });

  it("phiên đăng nhập thường không có dấu mượn", async () => {
    const member = await newUser("user");
    const issued = await startSession({ id: member.id, tokenVersion: 0 }, "test");
    expect((await readToken(issued.access))?.imp).toBeUndefined();
    const again = await refreshSession(issued.refresh!);
    expect((await readToken(again!.access))?.imp).toBeUndefined();
  });
});
