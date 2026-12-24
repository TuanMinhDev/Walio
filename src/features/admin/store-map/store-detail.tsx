"use client";
import { Power, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import { api } from "@/lib/api";
import type { KeyNode, StoreMap, StoreNode } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { CloudSection } from "../cloud-section";
import { StepHost } from "../confirm-step";
import { CopyLink } from "../storage-pool";
import { detailOf, usersOf, type Kind } from "./kinds";
import { MoveIn } from "./move-in";

export const KEY_STATE = {
  ready: { tone: "good", text: "Dùng được" },
  resting: { tone: "warn", text: "Đang nghỉ" },
  invalid: { tone: "danger", text: "Key lỗi" },
  off: { tone: "mut", text: "Đã tắt" },
} as const;
const CHANGE: Record<Exclude<Kind, "ai">, { shared: string; own: string }> = {
  db: { shared: "DB chung lấy từ DATABASE_URL trong .env, đổi ở máy chủ rồi khởi động lại.", own: "Muốn đưa ai ra khỏi DB này, bấm Xem ở người đó rồi chọn DB khác." },
  images: { shared: "Đây là kho ảnh chung, dùng cho mọi tài khoản chưa có kho riêng. Sửa khóa ngay bên dưới.", own: "Muốn đưa ai ra khỏi kho ảnh này, bấm Xem ở người đó rồi chọn kho khác." },
};

/** Bật, tắt, thử lại hoặc xóa một key. Xóa phải bấm hai lần. */
function KeyActions({ node, onGone }: { node: KeyNode; onGone: () => void }) {
  const id = node.id.replace("key:", "");
  const [asking, setAsking] = useState(false);
  const patch = useAction((body: object) => api.patch(`/admin/ai-keys/${id}`, body), { done: "Đã cập nhật key" });
  const remove = useAction(() => api.delete(`/admin/ai-keys/${id}`), { done: "Đã xóa key", onDone: onGone });
  if (asking) {
    return (
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="danger" disabled={remove.pending} onClick={() => remove.run()}>Xóa hẳn {node.name}</Button>
        <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>Giữ lại</Button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {(node.state === "resting" || node.state === "invalid") && <Button size="sm" variant="ghost" disabled={patch.pending} onClick={() => patch.run({ reset: true })}><RotateCcw aria-hidden />Thử lại ngay</Button>}
      <Button size="sm" variant="ghost" disabled={patch.pending} onClick={() => patch.run({ isActive: node.state === "off" })}><Power aria-hidden />{node.state === "off" ? "Bật" : "Tắt"}</Button>
      <Button size="sm" variant="dangerGhost" onClick={() => setAsking(true)}><Trash2 aria-hidden />Xóa</Button>
    </div>
  );
}

/** Chung, riêng, còn trống (kho tự cấp) hay chưa cài. */
export function KindTag({ node }: { node: StoreNode }) {
  if (node.missing) return <Tag tone="warn">Chưa cài</Tag>;
  if (node.free) return <Tag tone="mut">{node.poolId ? "Còn trống" : "Chưa ai dùng"}</Tag>;
  return <Tag tone={node.shared ? "tint" : "good"}>{node.shared ? "Chung" : "Riêng"}</Tag>;
}

/**
 * Kho chưa ai dùng. DB còn trống trong kho tự cấp: người đăng ký tiếp theo nhận, copy được link để truy vấn.
 * Kho ảnh chưa ai dùng: cũng cấp cho người đăng ký tiếp theo. Cả hai bỏ khỏi danh sách được (bấm hai lần).
 */
function FreeStore({ node, onGone }: { node: StoreNode; onGone: () => void }) {
  const [asking, setAsking] = useState(false);
  const isDb = Boolean(node.poolId);
  const remove = useAction(() => api.delete(isDb ? `/admin/storage-pool/${node.poolId}` : `/admin/image-stores/${node.imageId}`), { done: `Đã bỏ ${node.name} khỏi danh sách`, onDone: onGone });
  return (
    <div className="grid gap-3">
      <p className="rounded-xl bg-soft px-3.5 py-2.5 text-[14.5px]">
        {isDb
          ? "Chưa ai dùng. Người đăng ký mới mà chưa được gán trước sẽ nhận DB này làm DB riêng; các DB còn trống được cấp lần lượt từ trên xuống."
          : "Chưa ai dùng. Người đăng ký mới mà chưa được gán trước sẽ nhận kho ảnh này; các kho còn trống được cấp lần lượt từ trên xuống. Muốn cho ai dùng ngay thì chuyển họ vào ở dưới."}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {isDb && <span className="flex items-center gap-1 text-[14.5px] text-mut"><CopyLink path={`/admin/storage-pool/${node.poolId}/link`} label={`Copy link ${node.name}`} />Copy link để truy vấn</span>}
        {asking ? (
          <>
            <Button size="sm" variant="danger" disabled={remove.pending} onClick={() => remove.run()}>Bỏ hẳn {node.name} khỏi kho</Button>
            <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>Giữ lại</Button>
          </>
        ) : (
          <Button size="sm" variant="dangerGhost" onClick={() => setAsking(true)}><Trash2 aria-hidden />Bỏ khỏi kho</Button>
        )}
      </div>
      <p className="text-[13.5px] text-mut">{isDb ? "Bỏ khỏi kho chỉ xóa link khỏi app, không xóa gì trong DB đó." : "Bỏ khỏi danh sách chỉ xóa khóa khỏi app, không xóa gì trên Cloudinary."}</p>
    </div>
  );
}

/**
 * Modal chi tiết một kho: tên thật, là chung hay riêng, danh sách tài khoản đang dùng, và (với DB, kho ảnh) chuyển người vào kho.
 * Bấm Xem ở một người thì mở modal người đó thay cho modal kho (onOpenAccount).
 */
export function StoreDetail({ map, kind, node, onClose, onOpenAccount }: { map: StoreMap; kind: Kind; node: StoreNode; onClose: () => void; onOpenAccount: (userId: number) => void }) {
  const users = usersOf(map, kind, node.id);
  return (
    <ActionSheet title={node.missing ? "Kho ảnh chung" : node.name} onClose={onClose}>
      <StepHost>
        <div className="grid gap-4">
          <div>
            <p className="text-[15.5px] font-medium wrap-anywhere">{detailOf(node, kind)}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <KindTag node={node} />
              {node.note && <Tag tone="mut">{node.note}</Tag>}
              {kind === "ai" && <Tag tone={KEY_STATE[(node as KeyNode).state].tone}>{KEY_STATE[(node as KeyNode).state].text}</Tag>}
              {kind === "ai" && <Tag tone="mut">Đã dùng {(node as KeyNode).useCount} lần</Tag>}
            </div>
          </div>
          {node.free ? <><FreeStore node={node} onGone={onClose} />{kind !== "ai" && <MoveIn map={map} kind={kind} node={node} />}</> : (<>
          <div>
            <h3 className="font-semibold">Đang dùng: {users.length} tài khoản</h3>
            {users.length ? (
              <ul className="mt-1 divide-y divide-line">
                {users.map((u) => {
                  const row = (
                    <>
                      <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-full text-[14px] font-bold ${u.pending ? "bg-line text-mut" : "accent-bg text-white"}`}>{u.name.replace("@", "").charAt(0).toUpperCase() || "?"}</span>
                      <span className="min-w-0 flex-1"><b className="block truncate">{u.name}</b><small className="block truncate text-[13.5px] text-mut">{u.handle}</small></span>
                    </>
                  );
                  return (
                    <li key={u.id}>
                      {u.userId ? (
                        <button type="button" onClick={() => onOpenAccount(u.userId!)} className="flex w-full items-center gap-3 rounded-xl px-1.5 py-2.5 text-left hover:bg-soft">{row}<span className="text-[14px] font-semibold text-primary">Xem</span></button>
                      ) : (
                        <div className="flex items-center gap-3 px-1.5 py-2.5">{row}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-1 text-mut">{node.missing ? "Các tài khoản dùng kho chung chưa lưu được ảnh cho tới khi cài." : "Chưa có tài khoản nào dùng."}</p>
            )}
            {node.missing && users.length > 0 && <p className="mt-2 rounded-xl bg-warn-bg px-3.5 py-2.5 text-[14.5px] text-warn">Kho ảnh chung chưa cài nên các tài khoản này chưa lưu được ảnh.</p>}
          </div>
          {kind === "ai" ? <KeyActions node={node as KeyNode} onGone={onClose} /> : <p className="text-[14.5px] text-mut">{CHANGE[kind][node.shared ? "shared" : "own"]}</p>}
          {kind === "images" && node.shared && <CloudSection />}
          {kind !== "ai" && !node.missing && <MoveIn map={map} kind={kind} node={node} />}
          </>)}
        </div>
      </StepHost>
    </ActionSheet>
  );
}
