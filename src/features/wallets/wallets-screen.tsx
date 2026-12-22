"use client";
import { Info, Plus } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { Columns, Page } from "@/components/page";
import { TransactionRow } from "@/components/transaction-row";
import { Button } from "@/components/ui/button";
import { Empty, LoadError, Loading } from "@/components/ui/empty";
import { WalletCard } from "@/components/wallet-card";
import { formatMoney } from "@/lib/money";
import type { WalletDto } from "@/lib/types";
import { NO_FILTERS, useTransactions } from "../transactions/use-transactions";
import { TransferForm } from "./transfer-form";
import { useWallets } from "./use-wallets";
import { WalletDialog } from "./wallet-dialog";

const TRANSFERS_SHOWN = 6;

export function WalletsScreen() {
  const { data: wallets, error, refetch } = useWallets();
  const [editing, setEditing] = useState<WalletDto | "new" | null>(null);
  const active = wallets?.filter((w) => !w.isArchived) ?? [];
  const archived = wallets?.filter((w) => w.isArchived) ?? [];
  const total = wallets?.reduce((sum, w) => sum + w.balance, 0) ?? 0;
  return (
    <Page title="Ví" subtitle={wallets ? `Tổng số dư ${formatMoney(total)}` : "Đang tải"}
      actions={<Button variant="light" onClick={() => setEditing("new")}><Plus aria-hidden />Thêm ví</Button>}>
      {!wallets ? error ? <LoadError error={error} onRetry={refetch} /> : <Loading /> : (
        <>
          {active.length ? (
            <ul className="grid grid-cols-2 gap-3 sm:gap-[18px] lg:grid-cols-[repeat(auto-fill,minmax(230px,1fr))]">
              {active.map((w, i) => (
                <li key={w.id} className="animate-rise stagger" style={{ "--i": i } as CSSProperties}><button type="button" aria-label={`Sửa ví ${w.name}`} onClick={() => setEditing(w)} className="block w-full rounded-[18px] text-left"><WalletCard wallet={w} index={i} big /></button></li>
              ))}
            </ul>
          ) : <Empty title="Chưa có ví nào đang dùng" text="Thêm ví để bắt đầu ghi thu chi." />}
          {archived.length > 0 && <Archived wallets={archived} onSelect={setEditing} />}
          <Columns><RecentTransfers />{active.length > 1 && <TransferForm wallets={active} />}</Columns>
        </>
      )}
      {editing && <WalletDialog wallet={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </Page>
  );
}

function Archived({ wallets, onSelect }: { wallets: WalletDto[]; onSelect: (wallet: WalletDto) => void }) {
  return (
    <section>
      <h2>Ví đã cất</h2>
      <p className="mt-1 text-[14.5px] text-mut">Không hiện khi thêm giao dịch, số dư vẫn tính vào tổng.</p>
      <ul className="mt-2 divide-y divide-line">
        {wallets.map((w) => (
          <li key={w.id}><button type="button" onClick={() => onSelect(w)} className="-mx-2.5 flex w-[calc(100%+20px)] justify-between gap-4 rounded-xl px-2.5 py-3 text-left transition-colors hover:bg-soft"><span>{w.name}</span><b className="tabular">{formatMoney(w.balance)}</b></button></li>
        ))}
      </ul>
    </section>
  );
}

function RecentTransfers() {
  const { data } = useTransactions({ ...NO_FILTERS, type: "transfer" });
  const items = data?.pages[0].items.slice(0, TRANSFERS_SHOWN) ?? [];
  return (
    <section>
      <h2>Lần chuyển gần đây</h2>
      {data && !items.length && <p className="mt-3 text-mut">Chưa có lần chuyển nào.</p>}
      <ul className="mt-2 divide-y divide-line">{items.map((t) => <li key={t.id}><TransactionRow transaction={t} /></li>)}</ul>
      <p className="mt-3 flex gap-2 text-[14.5px] text-mut"><Info aria-hidden className="mt-0.5 size-[18px] shrink-0" />Chuyển giữa các ví không tính vào tổng thu hoặc tổng chi.</p>
    </section>
  );
}
