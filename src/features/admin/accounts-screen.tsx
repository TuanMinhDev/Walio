"use client";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Page } from "@/components/page";
import { Empty, LoadError, Loading } from "@/components/ui/empty";
import { api } from "@/lib/api";
import type { AccountDto, PendingStoreDto, StoreMap } from "@/lib/types";
import { AccountModal, useStoreMap } from "./account-detail";
import { accountHandle, PlaceTags } from "./account-tags";
import { PendingButton, PendingDetail, PendingDialog, pendingName, PendingTags } from "./pending-stores";

const ROW = "flex w-full items-center gap-3.5 rounded-2xl px-2 py-3.5 text-left transition-colors hover:bg-soft";

function AccountRow({ account, map, onOpen }: { account: AccountDto; map?: StoreMap; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className={ROW}>
        <span aria-hidden className="accent-bg grid size-11 shrink-0 place-items-center rounded-full text-[17px] font-bold text-white">
          {account.name.trim().charAt(0).toUpperCase() || "?"}
        </span>
        <div className="grid min-w-0 flex-1 gap-1.5">
          <div className="min-w-0">
            <b className="block truncate">{account.name}</b>
            <small className="block truncate text-[13.5px] text-mut">{accountHandle(account)}{account.note && ` · ${account.note}`}</small>
          </div>
          <PlaceTags account={account} map={map} />
        </div>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />
      </button>
    </li>
  );
}

/** Người được gán trước nằm ngay trong danh sách: vòng nét đứt, nhãn Chờ đăng ký. */
function PendingRow({ item, map, onOpen }: { item: PendingStoreDto; map?: StoreMap; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className={ROW}>
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-dashed border-field text-[17px] font-bold text-mut">?</span>
        <div className="grid min-w-0 flex-1 gap-1.5">
          <div className="min-w-0">
            <b className="block truncate">{pendingName(item)}</b>
            <small className="block truncate text-[13.5px] text-mut">Chưa đăng ký · gán trước{item.note && ` · ${item.note}`}</small>
          </div>
          <PendingTags item={item} map={map} />
        </div>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />
      </button>
    </li>
  );
}

const has = (term: string, ...values: (string | null | undefined)[]) => values.some((v) => v?.toLowerCase().includes(term));

/**
 * Mục Người dùng: mỗi dòng ghi sổ, ảnh và khóa AI của người đó đang ở đâu, người gán trước nằm cuối danh sách.
 * Ở đây chỉ chọn kho có sẵn rồi chuyển; thêm kho mới thì ở trang Kho DB, Kho ảnh.
 */
export function AccountsScreen() {
  const accounts = useQuery({ queryKey: ["accounts"], queryFn: () => api.get<AccountDto[]>("/admin/accounts") });
  const pending = useQuery({ queryKey: ["pending-stores"], queryFn: () => api.get<PendingStoreDto[]>("/admin/pending-stores") });
  const map = useStoreMap();
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const term = q.trim().toLowerCase();
  const shown = useMemo(() => {
    const all = accounts.data ?? [];
    return term ? all.filter((a) => has(term, a.name, a.phone, a.email, a.username, a.note)) : all;
  }, [accounts.data, term]);
  const waiting = useMemo(() => {
    const all = pending.data ?? [];
    return term ? all.filter((p) => has(term, p.account, p.note)) : all;
  }, [pending.data, term]);
  const openPending = pending.data?.find((p) => p.id === pendingId);
  const count = pending.data?.length ?? 0;
  const subtitle = accounts.data ? `${accounts.data.length} người dùng${count ? `, ${count} người gán trước` : ""}` : "Đang tải";

  return (
    <Page title="Người dùng" subtitle={subtitle}>
      <section>
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
          <p className="text-[14.5px] text-mut">
            Mỗi dòng ghi sổ, ảnh và khóa AI của người đó đang ở đâu. Bấm một người để chuyển sang kho khác, thêm khóa AI riêng,
            đặt lại mật khẩu hoặc mở app như người đó.
          </p>
          <PendingButton count={count} disabled={!map.data} onClick={() => setAdding(true)} />
        </div>
        <label className="mt-4 flex items-center gap-2.5 rounded-xl bg-soft px-3.5 inset-ring-[1.5px] inset-ring-track focus-within:inset-ring-primary">
          <Search aria-hidden className="size-5 text-mut" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên, số điện thoại, email" aria-label="Tìm người dùng"
            className="min-h-11 w-full bg-transparent outline-none" />
        </label>
        {!accounts.data ? (
          accounts.error ? <LoadError error={accounts.error} onRetry={accounts.refetch} /> : <div className="mt-4"><Loading rows={4} /></div>
        ) : shown.length || waiting.length ? (
          <ul className="mt-2 divide-y divide-line">
            {shown.map((a) => <AccountRow key={a.id} account={a} map={map.data} onOpen={() => setOpenId(a.id)} />)}
            {waiting.map((p) => <PendingRow key={`cho-${p.id}`} item={p} map={map.data} onOpen={() => setPendingId(p.id)} />)}
          </ul>
        ) : (
          <Empty title={q ? "Không thấy ai" : "Chưa có ai đăng ký"} text={q ? "Thử tìm bằng tên hoặc số điện thoại khác." : undefined} />
        )}
      </section>
      {openId !== null && <AccountModal id={openId} onClose={() => setOpenId(null)} />}
      {openPending && <PendingDetail item={openPending} map={map.data} onClose={() => setPendingId(null)} />}
      {adding && map.data && <PendingDialog map={map.data} onClose={() => setAdding(false)} />}
    </Page>
  );
}
