import { describe, expect, it } from "vitest";
import { newLedger } from "./helpers";
import { transactionSchema } from "@/server/modules/transactions/schema";
import { createTransaction, getTransaction, listTransactions, updateTransaction } from "@/server/modules/transactions/service";

describe("hình riêng của từng giao dịch", () => {
  it("lưu, đổi, bỏ hình; khoản chuyển ví không có hình", async () => {
    const { user, bank, cash, food } = await newLedger();
    const base = { amount: 45_000, date: "2026-12-20", note: "Ăn phở", walletId: bank } as const;
    const pho = await createTransaction(user, transactionSchema.parse({ ...base, type: "expense", categoryId: food, icon: "noodles" }));
    expect((await getTransaction(user.id, pho.id)).icon).toBe("noodles");

    await updateTransaction(user, pho.id, transactionSchema.parse({ ...base, type: "expense", categoryId: food, icon: "bubble-tea" }));
    expect((await getTransaction(user.id, pho.id)).icon).toBe("bubble-tea");
    // Bỏ hình riêng: về hình của danh mục.
    await updateTransaction(user, pho.id, transactionSchema.parse({ ...base, type: "expense", categoryId: food, icon: null }));
    const cleared = await getTransaction(user.id, pho.id);
    expect(cleared.icon).toBeNull();
    expect(cleared.category?.icon).toBe("utensils");

    // Không gửi icon (app cũ) cũng được, coi như không có hình riêng.
    const old = await createTransaction(user, transactionSchema.parse({ ...base, type: "expense", categoryId: food }));
    expect((await getTransaction(user.id, old.id)).icon).toBeNull();

    const moved = await createTransaction(user, transactionSchema.parse({ ...base, type: "transfer", toWalletId: cash, icon: "noodles" }));
    expect((await getTransaction(user.id, moved.id)).icon).toBeNull();

    const page = await listTransactions(user.id, { limit: 20 });
    expect(page.items.map((t) => t.icon).sort()).toEqual([null, null, null]);
  });

  it("tên hình lạ bị từ chối", () => {
    const bad = transactionSchema.safeParse({ type: "expense", amount: 1_000, date: "2026-12-20", note: "", walletId: 1, categoryId: 1, icon: "khong-co-hinh-nay" });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]).toMatchObject({ path: ["icon"], message: "Hình không hợp lệ" });
  });
});
