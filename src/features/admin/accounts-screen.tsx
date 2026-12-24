"use client";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Page } from "@/components/page";
import { Empty, LoadError, Loading } from "@/components/ui/empty";
import { api } from "@/lib/api";
import type { AccountDto } from "@/lib/types";
import { AccountModal } from "./account-detail";
import { accountHandle, PlaceTags } from "./account-tags";
import { PendingStores } from "./pending-stores";
import { StoragePool } from "./storage-pool";

function AccountRow({ account, onOpen }: { account: AccountDto; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3.5 rounded-2xl px-2 py-3.5 text-left transition-colors hover:bg-soft">
        <span aria-hidden className="accent-bg grid size-11 shrink-0 place-items-center rounded-full text-[17px] font-bold text-white">
          {account.name.trim().charAt(0).toUpperCase() || "?"}
        </span>
        <div className="grid min-w-0 flex-1 gap-1.5">
          <div className="min-w-0">
            <b className="block truncate">{account.name}</b>
            <small className="block truncate text-[13.5px] text-mut">{accountHandle(account)}{account.note && ` · ${account.note}`}</small>
          </div>
          <PlaceTags account={account} />
        </div>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />
      </button>
    </li>
  );
}

/** Mục Người dùng: mỗi dòng ghi sổ, ảnh và khóa AI của người đó đang ở đâu. Bấm một người mở modal, không sang trang khác. */
export function AccountsScreen() {
  const accounts = useQuery({ queryKey: ["accounts"], queryFn: () => api.get<AccountDto[]>("/admin/accounts") });
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const all = accounts.data ?? [];
    return term ? all.filter((a) => [a.name, a.phone, a.email, a.username, a.note].some((v) => v?.toLowerCase().includes(term))) : all;
  }, [accounts.data, q]);

  return (
    <Page title="Người dùng" subtitle={accounts.data ? `${accounts.data.length} người dùng` : "Đang tải"}>
      <section>
        <p className="text-[14.5px] text-mut">
          Mỗi dòng ghi sổ, ảnh và khóa AI của người đó đang ở đâu. Bấm một người để chuyển kho, thêm khóa AI riêng, đặt lại mật khẩu
          hoặc mở app như người đó. Người mới đăng ký dùng kho chung, trừ khi đã được gán trước ở khối bên dưới.
        </p>
        <label className="mt-4 flex items-center gap-2.5 rounded-xl bg-soft px-3.5 inset-ring-[1.5px] inset-ring-track focus-within:inset-ring-primary">
          <Search aria-hidden className="size-5 text-mut" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên, số điện thoại, email" aria-label="Tìm người dùng"
            className="min-h-11 w-full bg-transparent outline-none" />
        </label>
        {!accounts.data ? (
          accounts.error ? <LoadError error={accounts.error} onRetry={accounts.refetch} /> : <div className="mt-4"><Loading rows={4} /></div>
        ) : shown.length ? (
          <ul className="mt-2 divide-y divide-line">{shown.map((a) => <AccountRow key={a.id} account={a} onOpen={() => setOpenId(a.id)} />)}</ul>
        ) : (
          <Empty title={q ? "Không thấy ai" : "Chưa có ai đăng ký"} text={q ? "Thử tìm bằng tên hoặc số điện thoại khác." : undefined} />
        )}
      </section>
      {openId !== null && <AccountModal id={openId} onClose={() => setOpenId(null)} />}
      <StoragePool />
      <PendingStores />
    </Page>
  );
}
