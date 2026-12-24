"use client";
import { ChevronRight, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { SectionHead } from "@/components/page";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import type { KeyNode, StoreMap } from "@/lib/types";
import { AccountModal } from "../account-detail";
import { countText, detailOf, KINDS, nodesOf, type Kind } from "./kinds";
import { KEY_STATE, KindTag, StoreDetail } from "./store-detail";

const TEXT: Record<Kind, { list: string; add: string; addTitle: string; detail: string; help: string; empty: string }> = {
  db: { list: "Danh sách DB", add: "Thêm DB", addTitle: "Thêm DB", detail: "Tài khoản DB @ máy chủ / database", help: "DB 1 là DB chung. Các DB sau là DB riêng; dòng Còn trống là DB trong kho tự cấp, chờ người đăng ký tiếp theo nhận. Bấm một dòng để xem chi tiết.", empty: "Chưa có DB nào." },
  images: { list: "Danh sách kho ảnh", add: "Thêm kho ảnh", addTitle: "Thêm kho ảnh", detail: "Cloud name", help: "Mỗi kho ảnh là một tài khoản Cloudinary. Ảnh 1 là kho chung, bấm vào để sửa khóa. Dòng Chưa ai dùng chờ người đăng ký tiếp theo nhận, hoặc chọn cho ai đó ở mục Người dùng.", empty: "Chưa có kho ảnh nào." },
  ai: { list: "Danh sách key", add: "Thêm key", addTitle: "Thêm key chung", detail: "Tên gợi nhớ", help: "Key đánh số theo thứ tự thêm vào. Tài khoản có key riêng chỉ dùng key riêng, còn lại dùng các key chung. Bấm một dòng để xem ai đang dùng.", empty: "Chưa có key nào. Nói để ghi, chụp hóa đơn và trợ lý chưa dùng được. Bấm Thêm key để nhập." },
};
const TH = "px-2 py-2.5 sm:px-3 text-left text-[13px] font-semibold tracking-wide whitespace-nowrap text-mut uppercase first:pl-0";
const TD = "px-2 py-3 sm:px-3 align-middle first:pl-0";

/**
 * Bảng một loại kho, mỗi kho một dòng có tên theo số thứ tự. Nút Thêm ở góc trên phải mở modal chứa form (addForm).
 * Bấm một dòng mở modal chi tiết: ai đang dùng kho đó. Bấm Xem ở một người thì modal kho đóng, modal người đó mở.
 */
export function StoreTable({ map, kind, addForm }: { map: StoreMap; kind: Kind; addForm: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const { color, icon: Icon } = KINDS[kind];
  const text = TEXT[kind];
  const nodes = nodesOf(map, kind);
  const open = nodes.find((n) => n.id === openId);
  return (
    <section>
      <SectionHead title={<span className="flex items-center gap-2">{text.list}<Tag tone="tint">{nodes.filter((n) => !n.missing).length}</Tag></span>}>
        <Button size="sm" onClick={() => setAdding(true)}><Plus aria-hidden />{text.add}</Button>
      </SectionHead>
      <p className="mt-1 text-[14px] text-mut">{text.help}</p>
      {nodes.length ? (
        <div className="no-scrollbar -mx-1 mt-2 overflow-x-auto px-1">
          <table className="w-full border-collapse text-[15px]">
            <thead>
              <tr className="border-b border-line">
                <th className={TH}>Tên</th>
                <th className={`${TH} max-sm:hidden`}>{text.detail}</th>
                <th className={TH}>Loại</th>
                {kind === "ai" && <th className={TH}>Trạng thái</th>}
                <th className={TH}><span className="max-sm:hidden">Đang dùng</span><span className="sm:hidden">Dùng</span></th>
                <th className={TH}><span className="sr-only">Xem chi tiết</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {nodes.map((node) => (
                <tr key={node.id} onClick={() => setOpenId(node.id)} className="cursor-pointer transition-colors hover:bg-soft">
                  <td className={TD}>
                    <button type="button" aria-label={`Xem ai đang dùng ${node.name}`} className="flex items-center gap-3 text-left">
                      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: node.missing ? "#9aa8aa" : color }}><Icon className="size-[18px]" /></span>
                      <span className="min-w-0">
                        <b className="block whitespace-nowrap">{node.name}</b>
                        <small className="block max-w-[26vw] truncate text-[13px] text-mut sm:hidden">{detailOf(node, kind)}</small>
                      </span>
                    </button>
                  </td>
                  <td className={`${TD} max-w-[320px] wrap-anywhere max-sm:hidden`}>{detailOf(node, kind)}</td>
                  <td className={TD}><KindTag node={node} /></td>
                  {kind === "ai" && <td className={TD}><Tag tone={KEY_STATE[(node as KeyNode).state].tone}>{KEY_STATE[(node as KeyNode).state].text}</Tag></td>}
                  <td className={`${TD} whitespace-nowrap`}><span className="max-sm:hidden">{node.free ? "Chờ người nhận" : countText(node.accounts)}</span><span className="tabular font-semibold sm:hidden">{node.accounts}</span></td>
                  <td className={`${TD} w-8 pr-0 text-mut`}><ChevronRight aria-hidden className="size-5" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-3 rounded-2xl bg-warn-bg px-4 py-3 text-warn">{text.empty}</p>
      )}
      {open && <StoreDetail map={map} kind={kind} node={open} onClose={() => setOpenId(null)} onOpenAccount={(id) => { setOpenId(null); setAccountId(id); }} />}
      {accountId !== null && <AccountModal id={accountId} onClose={() => setAccountId(null)} />}
      {adding && <ActionSheet title={text.addTitle} wide onClose={() => setAdding(false)}>{addForm}</ActionSheet>}
    </section>
  );
}
