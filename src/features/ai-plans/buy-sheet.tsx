"use client";
import { useMutation } from "@tanstack/react-query";
import { Copy, Download, Hourglass, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { LoadError, Loading } from "@/components/ui/empty";
import { useToast } from "@/components/ui/toast";
import { dayOf, isYearly, timeOf } from "@/lib/ai-plans";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import { TIER_NAMES } from "@/lib/plans";
import type { AiOrderDto, AiPayment, PlanTier } from "@/lib/types";
import { useAction } from "@/lib/use-action";

function CopyRow({ label, value, copyText = value, strong }: { label: string; value: string; copyText?: string; strong?: boolean }) {
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      toast(`Đã copy ${label.toLowerCase()}`, "success");
    } catch {
      toast("Chưa copy được, bạn chép tay giúp nhé");
    }
  };
  return (
    <div className="flex min-h-12 items-center gap-3 border-t border-line px-3.5 first:border-0">
      <span className="w-[7.5em] shrink-0 text-[14px] text-mut">{label}</span>
      <b className={cn("min-w-0 flex-1 wrap-anywhere", strong && "w-fit flex-none rounded-lg bg-warn-bg px-2 py-0.5 text-warn")}>{value}</b>
      {strong && <span className="flex-1" />}
      <button type="button" onClick={copy} aria-label={`Copy ${label.toLowerCase()}`} className="grid size-10 shrink-0 place-items-center rounded-xl text-primary hover:bg-tint">
        <Copy aria-hidden className="size-[18px]" />
      </button>
    </div>
  );
}

/** Việc admin làm khi thấy tiền vào. */
const doneText = (o?: AiOrderDto) => (o?.upgrade ? "nâng cấp gói" : o?.tier ? "bật gói" : "cộng lượt");

/** Mở tấm bằng một gói muốn mua, một hạng muốn nâng lên, hoặc một đơn đang chờ. */
export type Start = { planId: number } | { upgrade: PlanTier } | { orderId: number };

/** Dòng tên đơn và dòng phụ ở đầu tấm. */
function orderHead(o: AiOrderDto) {
  if (o.upgrade && o.tier) return { title: `Nâng cấp lên ${TIER_NAMES[o.tier]}`, sub: `${o.credits.toLocaleString("vi-VN")} lượt AI mỗi tháng · giữ hạn tới ${o.expiresAt ? dayOf(o.expiresAt) : "cũ"} · bật khi admin xác nhận` };
  if (o.tier) return { title: `Gói ${TIER_NAMES[o.tier]} ${isYearly(o.days) ? "1 năm" : `${o.days} ngày`}`, sub: `${o.credits.toLocaleString("vi-VN")} lượt AI mỗi tháng · bật khi admin xác nhận` };
  return { title: `${o.credits.toLocaleString("vi-VN")} lượt`, sub: `Dùng trong ${o.days} ngày kể từ lúc cộng` };
}

/**
 * Tấm chuyển khoản mua gói: mã QR chuẩn VietQR đã điền số tiền và nội dung riêng của đơn, từng dòng có nút copy.
 * Mở bằng gói (tạo đơn, bấm lại đúng gói thì dùng lại đơn cũ) hoặc bằng một đơn đang chờ trong lịch sử.
 * Chuyển xong bấm Tôi đã chuyển khoản: đơn vào danh sách chờ của admin.
 */
export function BuySheet({ start, onClose }: { start: Start; onClose: () => void }) {
  const toast = useToast();
  const [cancelling, setCancelling] = useState(false);
  // Tạo hoặc mở đơn một lần khi mở tấm. Dùng mutation chứ không dùng query: lưu xong ở đâu đó app tải lại mọi query,
  // mà gửi lại lệnh tạo đơn sau khi vừa hủy sẽ sinh đơn mới.
  const pay = useMutation({
    mutationFn: () => ("orderId" in start ? api.get<AiPayment>(`/ai/orders/${start.orderId}`) : api.post<AiPayment>("/ai/orders", start)),
  });
  const { mutate } = pay;
  useEffect(() => mutate(), [mutate]);
  const p = pay.data;
  const sent = useAction(() => api.patch(`/ai/orders/${p!.order.id}`, { sent: true }), {
    onDone: () => {
      toast(`Đã báo admin. Admin thấy tiền vào sẽ ${doneText(p?.order)} và chuông báo bạn.`, "success");
      onClose();
    },
  });
  const cancel = useAction(() => api.delete(`/ai/orders/${p!.order.id}`), { done: "Đã hủy đơn", onDone: onClose });
  const pending = p?.order.status === "pending";
  const footer = !p ? undefined : cancelling ? (
    <div className="flex flex-wrap gap-2.5">
      <Button variant="danger" className="flex-1" disabled={cancel.pending} onClick={() => cancel.run()}>Hủy hẳn đơn này</Button>
      <Button variant="ghost" className="flex-1" onClick={() => setCancelling(false)}>Giữ đơn</Button>
    </div>
  ) : pending ? (
    <div className="flex gap-2.5">
      <Button variant="dangerGhost" onClick={() => setCancelling(true)}>Hủy đơn</Button>
      <Button className="flex-1" onClick={onClose}>Đóng</Button>
    </div>
  ) : (
    <div className="flex gap-2.5">
      <Button variant="ghost" onClick={onClose}>Để sau</Button>
      <Button className="flex-1" disabled={sent.pending} onClick={() => sent.run()}>{sent.pending ? "Đang gửi…" : "Tôi đã chuyển khoản"}</Button>
    </div>
  );
  return (
    <ActionSheet title={p ? (p.order.upgrade ? p.order.name : `Mua ${p.order.name}`) : "upgrade" in start ? "Nâng cấp gói" : "Mua gói"} onClose={onClose} footer={footer}>
      {!p ? (
        pay.error ? <LoadError error={pay.error} onRetry={() => mutate()} /> : <Loading rows={5} />
      ) : (
        <div className="grid gap-4">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-tint px-4 py-3">
            <span className="min-w-0">
              <b className="block text-[18px]">{orderHead(p.order).title}</b>
              <small className="block text-[13.5px] text-mut">{orderHead(p.order).sub}</small>
            </span>
            <b className="tabular shrink-0 text-[22px] text-strong">{formatMoney(p.order.price)}</b>
          </div>
          {pending && (
            <p className="flex items-start gap-2 rounded-2xl bg-warn-bg px-3.5 py-2.5 text-[14.5px] text-warn">
              <Hourglass aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>Bạn đã báo chuyển khoản lúc {timeOf(p.order.sentAt!)}. Admin thấy tiền vào sẽ {doneText(p.order)} và chuông báo bạn.</span>
            </p>
          )}
          <div className="grid justify-items-center gap-2 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh data URL máy chủ vẽ sẵn, không cần tối ưu */}
            <img src={p.qr} alt={`Mã QR chuyển ${formatMoney(p.order.price)} tới ${p.bank.name}, nội dung ${p.order.code}`} width={210} height={210}
              className="rounded-2xl bg-white p-1 shadow-[0_10px_30px_-14px_#0f172a59] ring-1 ring-line" />
            <small className="max-w-[26em] text-[13.5px] text-mut">Quét bằng app ngân hàng nào cũng được. Mã đã điền sẵn số tiền và nội dung.</small>
            <a href={p.qr} download={`ma-qr-${p.order.code?.replace(/\s/g, "-")}.png`} className="inline-flex min-h-10 items-center gap-1.5 text-[14.5px] font-semibold text-primary hover:underline">
              <Download aria-hidden className="size-4" />Lưu ảnh mã QR
            </a>
            <small className="max-w-[28em] text-[13px] text-mut">Đang mở app trên chính điện thoại này? Lưu ảnh mã QR, rồi trong app ngân hàng chọn quét ảnh từ thư viện.</small>
          </div>
          <div className="rounded-2xl ring-1 ring-line">
            <CopyRow label="Ngân hàng" value={p.bank.name} />
            <CopyRow label="Số tài khoản" value={p.bank.account} />
            <CopyRow label="Chủ tài khoản" value={p.bank.holder} />
            <CopyRow label="Số tiền" value={formatMoney(p.order.price)} copyText={String(p.order.price)} />
            <CopyRow label="Nội dung" value={p.order.code!} strong />
          </div>
          <p className="flex items-start gap-2 rounded-2xl bg-soft px-3.5 py-2.5 text-[14px] text-mut">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>Ghi đúng nội dung <b className="text-ink">{p.order.code}</b> để admin nhận ra đơn của bạn. {pending ? "" : "Chuyển xong bấm nút dưới."}</span>
          </p>
        </div>
      )}
    </ActionSheet>
  );
}
