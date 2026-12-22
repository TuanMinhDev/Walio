"use client";
import Link from "next/link";
import { SectionHead } from "@/components/page";
import { TextLink } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import type { KeyGroupNode, StoreMap, StoreNode } from "@/lib/types";
import { countText, KINDS, nodesOf, usersOf, type Kind } from "./kinds";

const KEY_STATE = {
  ready: { tone: "good", text: "Dùng được" },
  resting: { tone: "warn", text: "Đang nghỉ" },
  invalid: { tone: "danger", text: "Khóa lỗi" },
  off: { tone: "mut", text: "Đã tắt" },
} as const;
const HELP: Record<Kind, { text: string; href: string; link: string }> = {
  db: { text: "DB chung lấy từ DATABASE_URL trong .env. DB riêng gán trong từng tài khoản.", href: "/quan-tri/tai-khoan", link: "Gán DB riêng" },
  images: { text: "Kho ảnh là tài khoản Cloudinary. Kho chung cài ở Khóa AI và ảnh, kho riêng gán trong từng tài khoản.", href: "/quan-tri/dich-vu", link: "Cài kho ảnh chung" },
  ai: { text: "Tài khoản có khóa riêng chỉ dùng khóa riêng; còn lại dùng nhóm khóa chung.", href: "/quan-tri/dich-vu", link: "Thêm khóa chung" },
};

function Users({ map, kind, node }: { map: StoreMap; kind: Kind; node: StoreNode }) {
  const users = usersOf(map, kind, node.id);
  if (!users.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {users.map((u) => (
        <li key={u.id}>
          {u.userId ? (
            <Link href={`/quan-tri/tai-khoan/${u.userId}`} className="inline-flex min-h-8 items-center rounded-full bg-soft px-3 text-[13.5px] font-medium hover:bg-tint">{u.name}</Link>
          ) : (
            <span className="inline-flex min-h-8 items-center rounded-full border border-dashed border-field px-3 text-[13.5px] text-mut">{u.name} · chưa đăng ký</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function Keys({ group }: { group: KeyGroupNode }) {
  if (!group.keys.length) return <p className="mt-2 text-[14px] text-mut">Chưa có khóa nào. Nói để ghi, chụp hóa đơn và trợ lý chưa dùng được với nhóm này.</p>;
  return (
    <ul className="mt-2 grid gap-1.5">
      {group.keys.map((k) => (
        <li key={k.id} className="flex items-center gap-2 rounded-xl bg-soft px-3 py-2 text-[14px]">
          <span className="min-w-0 flex-1 truncate"><b>{k.label}</b> <span className="text-mut">{k.hint} · {k.useCount} lần dùng</span></span>
          <Tag tone={KEY_STATE[k.state].tone}>{KEY_STATE[k.state].text}</Tag>
        </li>
      ))}
    </ul>
  );
}

/** Danh sách một loại kho: mỗi kho ghi là chung hay riêng, ai đang dùng; riêng kho khóa AI ghi thêm từng khóa. */
export function StoreList({ map, kind }: { map: StoreMap; kind: Kind }) {
  const { title, color, icon: Icon } = KINDS[kind];
  const nodes = nodesOf(map, kind);
  return (
    <section>
      <SectionHead title={<span className="flex items-center gap-2"><Icon aria-hidden className="size-5" style={{ color }} />{title}</span>}><Tag tone="tint">{nodes.length} kho</Tag></SectionHead>
      <p className="mt-1 text-[14px] text-mut">{HELP[kind].text}</p>
      <ul className="mt-2 divide-y divide-line">
        {nodes.map((node) => (
          <li key={node.id} className="py-3.5">
            <div className="flex items-start gap-2">
              <b className="min-w-0 flex-1 text-[15px] wrap-anywhere">{node.label}</b>
              {node.missing ? <Tag tone="warn">Chưa có</Tag> : <Tag tone={node.shared ? "tint" : "good"}>{node.shared ? "Chung" : "Riêng"}</Tag>}
            </div>
            <small className="block text-[13.5px] text-mut">{countText(node.accounts)}</small>
            {kind === "ai" && <Keys group={node as KeyGroupNode} />}
            <Users map={map} kind={kind} node={node} />
          </li>
        ))}
      </ul>
      <TextLink href={HELP[kind].href} className="mt-1">{HELP[kind].link}</TextLink>
    </section>
  );
}
