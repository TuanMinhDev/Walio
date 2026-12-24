import { Tag } from "@/components/ui/tag";
import type { AccountDto, StoreMap } from "@/lib/types";
import { shortDb } from "./store-choices";
import { nodesOf } from "./store-map/kinds";

/**
 * Ba nhãn ngắn: sổ, ảnh, khóa AI của tài khoản đang ở chỗ chung hay chỗ riêng. Có sơ đồ kho thì ghi tên kho như ở trang Kho
 * (DB 2, Ảnh 3) cho dễ đối chiếu; chưa tải xong sơ đồ thì DB ghi tên database, ảnh ghi cloud name.
 */
export function PlaceTags({ account, map }: { account: AccountDto; map?: StoreMap }) {
  const spot = map?.accounts.find((a) => a.userId === account.id);
  const name = (kind: "db" | "images") => (map && spot ? nodesOf(map, kind).find((n) => n.id === spot[kind])?.name : undefined);
  return (
    <div className="flex flex-wrap gap-1.5">
      {account.db.label ? <Tag tone="tint">DB riêng · {name("db") ?? shortDb(account.db.label)}</Tag> : <Tag tone="mut">DB chung</Tag>}
      {account.images.name ? <Tag tone="tint">Ảnh · {name("images") ?? account.images.name}</Tag> : <Tag tone="mut">Ảnh chung</Tag>}
      {account.ai.own ? (
        <Tag tone={account.ai.ready ? "good" : "warn"}>AI riêng · {account.ai.ready}/{account.ai.own} khóa dùng được</Tag>
      ) : (
        <Tag tone="mut">Khóa AI chung</Tag>
      )}
    </div>
  );
}

export const accountHandle = (a: Pick<AccountDto, "email" | "username" | "phone">) => a.phone ?? a.email ?? (a.username ? `@${a.username}` : "");
