"use client";
import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, MoneyInput, Select } from "@/components/ui/field";
import { WALLET_TYPES } from "@/components/wallet-card";
import { api } from "@/lib/api";
import type { WalletDto, WalletType } from "@/lib/types";
import { useAction } from "@/lib/use-action";

/** Thêm ví mới, hoặc sửa, cất, xóa ví đang có. */
export function WalletDialog({ wallet, onClose }: { wallet?: WalletDto; onClose: () => void }) {
  const [name, setName] = useState(wallet?.name ?? "");
  const [type, setType] = useState<WalletType>(wallet?.type ?? "bank");
  const [openingBalance, setOpening] = useState(wallet?.openingBalance ?? 0);
  const path = `/wallets/${wallet?.id}`;
  const save = useAction(() => (wallet ? api.patch(path, { name, type, openingBalance }) : api.post("/wallets", { name, type, openingBalance })), { done: wallet ? "Đã lưu ví" : "Đã thêm ví", onDone: onClose });
  const archive = useAction(() => api.patch(path, { isArchived: !wallet?.isArchived }), { done: wallet?.isArchived ? "Đã dùng lại ví" : "Đã cất ví", onDone: onClose });
  const remove = useAction(() => api.delete(path), { done: "Đã xóa ví", onDone: onClose });
  return (
    <Dialog title={wallet ? "Sửa ví" : "Thêm ví"} onClose={onClose}>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
        <Input label="Tên ví" value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} error={save.errorOf("name")} />
        <Select label="Loại ví" value={type} onChange={(e) => setType(e.target.value as WalletType)}>
          {Object.entries(WALLET_TYPES).map(([key, { name: label }]) => <option key={key} value={key}>{label}</option>)}
        </Select>
        <MoneyInput label="Số dư đầu" value={openingBalance} onValue={setOpening} hint="Số tiền có trong ví trước giao dịch đầu tiên" error={save.errorOf("openingBalance")} />
        <Button type="submit" disabled={save.pending}>{wallet ? "Lưu ví" : "Thêm ví"}</Button>
      </form>
      {wallet && (
        <div className="flex flex-wrap gap-2.5 border-t border-line pt-4">
          <Button variant="ghost" size="sm" disabled={archive.pending} onClick={() => archive.run()}>{wallet.isArchived ? <><ArchiveRestore aria-hidden />Dùng lại</> : <><Archive aria-hidden />Cất ví</>}</Button>
          <Button variant="dangerGhost" size="sm" disabled={remove.pending} onClick={() => remove.run()}><Trash2 aria-hidden />Xóa ví</Button>
          <p className="w-full text-sm text-mut">Chỉ xóa được ví chưa có giao dịch. Ví đã dùng thì cất đi để giữ lịch sử.</p>
        </div>
      )}
    </Dialog>
  );
}
