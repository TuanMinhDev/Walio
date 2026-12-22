/** Mọi số tiền là số nguyên đồng. */
export const MAX_AMOUNT = 999_999_999_999;

export const formatNumber = (n: number) => Math.round(n).toLocaleString("vi-VN");
export const formatMoney = (n: number) => `${formatNumber(n)}đ`;

export type MoneyUnit = { size: number; name: string; short: string };
const UNITS: MoneyUnit[] = [
  { size: 1e9, name: "Tỷ đồng", short: "tỷ" },
  { size: 1e6, name: "Triệu đồng", short: "tr" },
  { size: 1e3, name: "Nghìn đồng", short: "nghìn" },
];
/** Đơn vị vừa với số lớn nhất cần hiện. Dưới 1 triệu thì tính bằng nghìn. */
export const moneyUnit = (largest: number) => UNITS.find((u) => Math.abs(largest) >= u.size) ?? UNITS[UNITS.length - 1];

/** 8500000 -> "8,5 tr", 45000 -> "45 nghìn" */
export function formatCompact(n: number) {
  if (Math.abs(n) < 1000) return formatMoney(n);
  const unit = moneyUnit(n);
  return `${(n / unit.size).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} ${unit.short}`;
}
export const formatPercent = (n: number) => `${Math.round(n)}%`;

/** Lấy số từ ô nhập, bỏ dấu chấm và ký tự khác. */
export const parseAmount = (text: string) => Number(text.replace(/\D/g, "").slice(0, 12)) || 0;
