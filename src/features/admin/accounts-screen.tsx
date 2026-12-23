"use client";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Page } from "@/components/page";
import { Empty, LoadError, Loading } from "@/components/ui/empty";
import { Tag } from "@/components/ui/tag";
import { api } from "@/lib/api";
import type { AccountDto } from "@/lib/types";
import { PendingStores } from "./pending-stores";

/** Ba nhãn ngắn: sổ, ảnh, khóa AI của tài khoản đang ở chỗ chung hay chỗ riêng. */
export function PlaceTags({ account }: { account: AccountDto }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {account.db.label ? <Tag tone="tint">DB riêng · {account.db.label}</Tag> : <Tag tone="mut">DB chung</Tag>}
      {account.images.name ? <Tag tone="tint">Ảnh · {account.images.name}</Tag> : <Tag tone="mut">Ảnh chung</Tag>}
      {account.ai.own ? (
        <Tag tone={account.ai.ready ? "good" : "warn"}>AI riêng · {account.ai.ready}/{account.ai.own} khóa dùng được</Tag>
      ) : (
        <Tag tone="mut">Khóa AI chung</Tag>
      )}
    </div>
  );
}

export const accountHandle = (a: Pick<AccountDto, "email" | "username" | "phone">) => a.phone ?? a.email ?? (a.username ? `@${a.username}` : "");

function AccountRow({ account }: { account: AccountDto }) {
  return (
    <li>
      <Link href={`/quan-tri/tai-khoan/${account.id}`} className="flex items-center gap-3.5 rounded-2xl px-2 py-3.5 transition-colors hover:bg-soft">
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
      </Link>
    </li>
  );
}

/** Mọi tài khoản người dùng, mỗi dòng ghi sổ, ảnh và khóa AI của họ đang ở đâu. Bấm vào để gán hoặc chuyển. */
export function AccountsScreen() {
  const accounts = useQuery({ queryKey: ["accounts"], queryFn: () => api.get<AccountDto[]>("/admin/accounts") });
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const all = accounts.data ?? [];
    return term ? all.filter((a) => [a.name, a.email, a.username, a.note].some((v) => v?.toLowerCase().includes(term))) : all;
  }, [accounts.data, q]);

  return (
    <Page title="Tài khoản" subtitle={accounts.data ? `${accounts.data.length} tài khoản người dùng` : "Đang tải"}>
      <section>
        <p className="text-[14.5px] text-mut">
          Người mới đăng ký dùng DB chung trong .env, Cloudinary chung và khóa AI chung, trừ khi đã được gán trước ở khối bên dưới.
          Mở một tài khoản để gán DB riêng, Cloudinary riêng hoặc nhóm khóa AI riêng; dữ liệu và ảnh đang có được chuyển sang chỗ mới.
        </p>
        <label className="mt-4 flex items-center gap-2.5 rounded-xl bg-soft px-3.5 inset-ring-[1.5px] inset-ring-track focus-within:inset-ring-primary">
          <Search aria-hidden className="size-5 text-mut" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên, email, tên đăng nhập" aria-label="Tìm tài khoản"
            className="min-h-11 w-full bg-transparent outline-none" />
        </label>
        {!accounts.data ? (
          accounts.error ? <LoadError error={accounts.error} onRetry={accounts.refetch} /> : <div className="mt-4"><Loading rows={4} /></div>
        ) : shown.length ? (
          <ul className="mt-2 divide-y divide-line">{shown.map((a) => <AccountRow key={a.id} account={a} />)}</ul>
        ) : (
          <Empty title={q ? "Không thấy tài khoản nào" : "Chưa có ai đăng ký"} text={q ? "Thử tìm bằng tên hoặc email khác." : undefined} />
        )}
      </section>
      <PendingStores />
    </Page>
  );
}
