"use client";
import { Database, Images, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Tag } from "@/components/ui/tag";
import { api } from "@/lib/api";
import type { PendingStoreDto, StoreMap, StoreMapAccount, StoreNode } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { freeText, pickRef, subOf, type MoveKind } from "./store-choices";
import { nodesOf, usersOf } from "./store-map/kinds";

/** Dòng trong ô chọn: tên kho, tên database hay cloud name, rồi số người đang dùng hoặc còn trống. */
const optionText = (map: StoreMap, kind: MoveKind, node: StoreNode) => {
  const users = usersOf(map, kind, node.id).length;
  return `${node.name} · ${subOf(node, kind)}${users ? ` · ${users} người` : node.shared ? "" : ` · ${freeText(node)}`}`;
};

/** Dòng nhắc dưới ô chọn: ai đang dùng kho này, hay kho này sẽ được giữ chỗ cho người gán trước. */
function hintOf(map: StoreMap, kind: MoveKind, node: StoreNode | undefined) {
  // Đã gán trước thì lúc đăng ký không tự cấp thêm: chọn chung là người này ở chỗ chung.
  if (!node || node.shared) return kind === "db" ? "Dùng DB chung, không tự cấp DB riêng cho người này." : "Dùng kho ảnh chung, không tự cấp kho ảnh riêng cho người này.";
  const users = usersOf(map, kind, node.id);
  if (users.length) return `Đang có: ${users.map((u) => u.name).join(", ")}. Sổ và ảnh của mỗi người vẫn tách riêng.`;
  return `${node.poolId ? "DB còn trống" : "Kho ảnh chưa ai dùng"}: giữ chỗ cho người này, không cấp cho người đăng ký khác nữa.`;
}

function StoreSelect({ map, kind, value, onChange, error }: { map: StoreMap; kind: MoveKind; value: string; onChange: (v: string) => void; error?: string }) {
  const nodes = nodesOf(map, kind).filter((n) => !n.missing);
  return (
    <Select label={kind === "db" ? "DB" : "Kho ảnh"} value={value} onChange={(e) => onChange(e.target.value)} error={error}
      hint={hintOf(map, kind, nodes.find((n) => n.id === value))}>
      {!nodes.some((n) => n.shared) && <option value="">{kind === "db" ? "DB chung" : "Ảnh chung (chưa cài)"}</option>}
      {nodes.map((n) => <option key={n.id} value={n.id}>{optionText(map, kind, n)}</option>)}
    </Select>
  );
}

const sharedId = (map: StoreMap, kind: MoveKind) => nodesOf(map, kind).find((n) => n.shared && !n.missing)?.id ?? "";

/**
 * Gán trước cho người chưa đăng ký: chỉ chọn DB và kho ảnh có sẵn ở trang Kho DB, Kho ảnh, không dán link hay nhập khóa.
 * Họ đăng ký đúng số điện thoại hay email này là vào thẳng kho đã chọn.
 */
export function PendingDialog({ map, onClose }: { map: StoreMap; onClose: () => void }) {
  const [account, setAccount] = useState("");
  const [db, setDb] = useState(() => sharedId(map, "db"));
  const [images, setImages] = useState(() => sharedId(map, "images"));
  const [note, setNote] = useState("");
  const refFor = (kind: MoveKind, id: string) => {
    const node = nodesOf(map, kind).find((n) => n.id === id);
    return node ? pickRef(map, kind, node) : null;
  };
  const dbRef = refFor("db", db);
  const imagesRef = refFor("images", images);
  const add = useAction(() => api.post("/admin/pending-stores", { account, db: dbRef, images: imagesRef, note }), { done: "Đã gán trước", onDone: onClose });
  const hasPlace = Boolean(dbRef || imagesRef);
  return (
    <ActionSheet title="Gán trước cho người chưa đăng ký" onClose={onClose}
      footer={<Button type="submit" form="pending-form" className="w-full" disabled={!account.trim() || !hasPlace || add.pending}>{add.pending ? "Đang gán" : "Gán trước"}</Button>}>
      <form id="pending-form" noValidate data-plain className="grid gap-3.5" onSubmit={(e) => { e.preventDefault(); if (hasPlace) add.run(); }}>
        <p className="text-[14.5px] text-mut">Người đó đăng ký đúng số điện thoại hoặc email này thì sổ và ảnh vào thẳng kho đã chọn.</p>
        <Input label="Số điện thoại hoặc email" value={account} spellCheck={false} autoComplete="off" autoCapitalize="none" placeholder="0912345678 hoặc ten@email.com"
          onChange={(e) => setAccount(e.target.value)} error={add.errorOf("account")} />
        <StoreSelect map={map} kind="db" value={db} onChange={setDb} error={add.errorOf("db")} />
        <StoreSelect map={map} kind="images" value={images} onChange={setImages} error={add.errorOf("images")} />
        {!hasPlace && <p className="text-[14px] text-mut">Chọn ít nhất một DB riêng hoặc một kho ảnh riêng thì mới gán trước được.</p>}
        <Input label="Ghi chú (nếu có)" value={note} maxLength={255} autoComplete="off" placeholder="Ví dụ: chị Hà giới thiệu" onChange={(e) => setNote(e.target.value)} error={add.errorOf("note")} />
        <p className="text-[14px] text-mut">
          Cần kho mới? Thêm ở{" "}
          <Link href="/quan-tri/kho-db" className="font-semibold text-primary hover:underline">Kho DB</Link> hoặc{" "}
          <Link href="/quan-tri/kho-anh" className="font-semibold text-primary hover:underline">Kho ảnh</Link> rồi quay lại chọn.
        </p>
      </form>
    </ActionSheet>
  );
}

/** Tên kho trên sơ đồ mà người gán trước sẽ vào, ví dụ DB 4. */
export const nodeName = (map: StoreMap | undefined, kind: MoveKind, account: StoreMapAccount | undefined) =>
  map && account ? nodesOf(map, kind).find((n) => n.id === account[kind]) : undefined;

/** Nhãn kho của một người gán trước: DB riêng · DB 4, Ảnh · Ảnh 3, kèm Chờ đăng ký. */
export function PendingTags({ item, map }: { item: PendingStoreDto; map?: StoreMap }) {
  const spot = map?.accounts.find((a) => a.id === `cho:${item.id}`);
  const db = nodeName(map, "db", spot);
  const images = nodeName(map, "images", spot);
  return (
    <div className="flex flex-wrap gap-1.5">
      {item.dbLabel ? <Tag tone="tint">DB riêng · {db?.name ?? item.dbLabel.split("/").pop()}</Tag> : <Tag tone="mut">DB chung</Tag>}
      {item.cloudName ? <Tag tone="tint">Ảnh · {images?.name ?? item.cloudName}</Tag> : <Tag tone="mut">Ảnh chung</Tag>}
      <Tag tone="warn">Chờ đăng ký</Tag>
    </div>
  );
}

/** Email và số điện thoại ghi nguyên, tên đăng nhập thì thêm @ phía trước. */
export const pendingName = (item: Pick<PendingStoreDto, "account">) => (item.account.includes("@") || /^[\d+]/.test(item.account) ? item.account : `@${item.account}`);

/** Bấm một người gán trước: xem kho đã giữ cho họ, bỏ gán trước thì hỏi lại một lần. */
export function PendingDetail({ item, map, onClose }: { item: PendingStoreDto; map?: StoreMap; onClose: () => void }) {
  const [asking, setAsking] = useState(false);
  const remove = useAction(() => api.delete(`/admin/pending-stores/${item.id}`), { done: "Đã bỏ gán trước", onDone: onClose });
  const spot = map?.accounts.find((a) => a.id === `cho:${item.id}`);
  const db = nodeName(map, "db", spot);
  const images = nodeName(map, "images", spot);
  return (
    <ActionSheet title={pendingName(item)} onClose={onClose}>
      <div className="grid gap-4">
        <PendingTags item={item} map={map} />
        <p className="text-[14.5px] text-mut">Chưa đăng ký{item.note && ` · ${item.note}`}. Đăng ký đúng {item.account.includes("@") ? "email" : "số điện thoại"} này là vào thẳng các kho dưới đây.</p>
        <ul className="grid gap-2.5">
          <li className="flex items-center gap-3 rounded-2xl bg-soft px-3.5 py-3">
            <Database aria-hidden className="size-5 shrink-0 text-primary" />
            <div className="min-w-0"><b className="block">{db?.name ?? "DB chung"}</b><small className="block truncate text-[13.5px] text-mut">{item.dbLabel ?? "Dùng chung với mọi người"}</small></div>
          </li>
          <li className="flex items-center gap-3 rounded-2xl bg-soft px-3.5 py-3">
            <Images aria-hidden className="size-5 shrink-0 text-primary" />
            <div className="min-w-0"><b className="block">{images?.name ?? "Ảnh chung"}</b><small className="block truncate text-[13.5px] text-mut">{item.cloudName ?? "Dùng kho ảnh chung"}</small></div>
          </li>
        </ul>
        {asking ? (
          <div className="grid gap-3 rounded-2xl bg-danger-bg p-4">
            <p className="text-[14.5px]">
              Bỏ gán trước cho {pendingName(item)}? Người này đăng ký sau sẽ được cấp như người mới. Các kho vẫn giữ nguyên;
              DB hay kho ảnh đang giữ chỗ cho người này thì trở lại còn trống cho người đăng ký khác.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="danger" disabled={remove.pending} onClick={() => remove.run()}>{remove.pending ? "Đang bỏ" : "Bỏ gán trước"}</Button>
              <Button variant="ghost" disabled={remove.pending} onClick={() => setAsking(false)}>Thôi</Button>
            </div>
          </div>
        ) : (
          <div><Button variant="dangerGhost" onClick={() => setAsking(true)}>Bỏ gán trước</Button></div>
        )}
      </div>
    </ActionSheet>
  );
}

/** Nút Gán trước ở đầu danh sách Người dùng, kèm số người đang chờ đăng ký. */
export function PendingButton({ count, disabled, onClick }: { count: number; disabled: boolean; onClick: () => void }) {
  return (
    <Button size="sm" disabled={disabled} onClick={onClick} className="shrink-0">
      <UserPlus aria-hidden />Gán trước
      {count > 0 && <span className="grid min-w-6 place-items-center rounded-full bg-white/25 px-1.5 text-[13px]">{count}</span>}
    </Button>
  );
}
