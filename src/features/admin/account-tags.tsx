import { Tag } from "@/components/ui/tag";
import type { AccountDto } from "@/lib/types";
import { shortDb } from "./store-choices";

/** Ba nhãn ngắn: sổ, ảnh, khóa AI của tài khoản đang ở chỗ chung hay chỗ riêng. DB chỉ ghi tên database cho khỏi tràn. */
export function PlaceTags({ account }: { account: AccountDto }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {account.db.label ? <Tag tone="tint">DB riêng · {shortDb(account.db.label)}</Tag> : <Tag tone="mut">DB chung</Tag>}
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
