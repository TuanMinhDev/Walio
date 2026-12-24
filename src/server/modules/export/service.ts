import { categoryLabel } from "@/lib/category-tree";
import { z } from "zod";
import { formatDate, fromDbDate } from "@/lib/dates";
import { ledger } from "@/server/ledger/context";

export const exportQuerySchema = z.object({ format: z.enum(["csv", "json"]).default("csv") });

const TYPE_NAMES = { income: "Thu", expense: "Chi", transfer: "Chuyển ví" };
const HEADER = ["Ngày", "Loại", "Số tiền", "Danh mục", "Ví", "Sang ví", "Ghi chú"];

/** Ô bắt đầu bằng = + - @ có thể bị Excel hiểu là công thức, nên thêm dấu nháy. */
export function csvCell(value: string | number) {
  const text = typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const loadTransactions = (userId: number) =>
  ledger().transaction.findMany({
    where: { userId },
    orderBy: [{ transactionDate: "asc" }, { id: "asc" }],
    include: { wallet: { select: { name: true } }, toWallet: { select: { name: true } }, category: { select: { name: true, parent: { select: { name: true } } } } },
  });

export async function exportCsv(userId: number) {
  const rows = (await loadTransactions(userId)).map((t) => [
    formatDate(fromDbDate(t.transactionDate)), TYPE_NAMES[t.type], Number(t.amount),
    t.category ? categoryLabel(t.category) : "", t.wallet.name, t.toWallet?.name ?? "", t.note,
  ]);
  // Ký tự BOM để Excel đọc đúng tiếng Việt.
  return "\uFEFF" + [HEADER, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export async function exportBackup(userId: number) {
  const [wallets, categories, transactions, budgets] = await Promise.all([
    ledger().wallet.findMany({ where: { userId }, omit: { userId: true } }),
    ledger().category.findMany({ where: { OR: [{ userId }, { userId: null }] }, omit: { userId: true } }),
    ledger().transaction.findMany({ where: { userId }, omit: { userId: true }, orderBy: { id: "asc" } }),
    ledger().budget.findMany({ where: { userId }, omit: { userId: true, scopeKey: true } }),
  ]);
  const data = { version: 1, exportedAt: new Date(), wallets, categories, transactions, budgets };
  return JSON.stringify(data, (_, v) => (typeof v === "bigint" ? Number(v) : v), 2);
}
