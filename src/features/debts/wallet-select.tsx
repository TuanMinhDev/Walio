"use client";
import { Select } from "@/components/ui/field";
import { useWallets } from "../wallets/use-wallets";

type Props = { label: string; value: number | null; onChange: (id: number | null) => void; hint: string; error?: string; keep?: number | null };

/** Chọn ví cho tiền nợ, hoặc không gắn ví. keep: ví đang gắn sẵn, vẫn hiện dù đã cất. */
export function WalletSelect({ label, value, onChange, hint, error, keep }: Props) {
  const { data: wallets } = useWallets();
  const options = wallets?.filter((w) => !w.isArchived || w.id === keep) ?? [];
  return (
    <Select label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} hint={value ? hint : "Chỉ ghi vào sổ nợ, số dư các ví giữ nguyên."} error={error}>
      <option value="">Không gắn ví</option>
      {options.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
    </Select>
  );
}
