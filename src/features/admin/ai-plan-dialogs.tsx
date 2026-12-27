"use client";
import { useQuery } from "@tanstack/react-query";
import { Info, Trash2 } from "lucide-react";
import { useState } from "react";
import { Sticker } from "@/components/sticker";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, MoneyInput, Select } from "@/components/ui/field";
import { timeOf } from "@/lib/ai-plans";
import { api } from "@/lib/api";
import { BANKS } from "@/lib/banks";
import { formatMoney, formatNumber } from "@/lib/money";
import type { AccountAi, AdminAiOrder, AiBank, AiPlanDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";


function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-4 border-t border-line py-2.5 first:border-0"><span className="text-mut">{label}</span><span className="min-w-0 text-right font-medium">{children}</span></div>;
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="flex items-start gap-2 rounded-2xl bg-soft px-3.5 py-2.5 text-[14px] text-mut"><Info aria-hidden className="mt-0.5 size-4 shrink-0" /><span>{children}</span></p>;
}

/**
 * Một đơn đang chờ (hoặc chỉ mở mã QR): admin mở app ngân hàng, thấy đúng số tiền và nội dung thì bấm cộng lượt.
 * Từ chối thì ghi lý do, người mua thấy lý do ở chuông và lịch sử.
 */
export function OrderSheet({ order, onClose }: { order: AdminAiOrder; onClose: () => void }) {
  const ai = useQuery({ queryKey: ["account-ai", order.user.id], queryFn: () => api.get<AccountAi>(`/admin/accounts/${order.user.id}/ai`) });
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const confirm = useAction(() => api.post(`/admin/ai-orders/${order.id}`, { action: "confirm" }), { done: `Đã cộng ${formatNumber(order.credits)} lượt cho ${order.user.name}`, onDone: onClose });
  const reject = useAction(() => api.post(`/admin/ai-orders/${order.id}`, { action: "reject", reason }), { done: "Đã từ chối đơn", onDone: onClose });
  const credit = ai.data?.credit;
  const footer = rejecting ? (
    <div className="flex flex-wrap gap-2.5">
      <Button variant="danger" className="flex-1" disabled={reject.pending} onClick={() => reject.run()}>Từ chối đơn</Button>
      <Button variant="ghost" onClick={() => setRejecting(false)}>Quay lại</Button>
    </div>
  ) : (
    <div className="flex flex-wrap gap-2.5">
      <Button variant="dangerGhost" onClick={() => setRejecting(true)}>Từ chối</Button>
      <Button className="flex-1" disabled={confirm.pending} onClick={() => confirm.run()}>{confirm.pending ? "Đang cộng…" : `Đã nhận tiền, cộng ${formatNumber(order.credits)} lượt`}</Button>
    </div>
  );
  return (
    <ActionSheet title={`Đơn của ${order.user.name}`} onClose={onClose} footer={footer}>
      <div className="grid gap-4">
        <div className="flex items-center gap-3 rounded-2xl bg-tint px-4 py-3">
          <Sticker name="ui-sparkles" size={36} />
          <span className="min-w-0 flex-1">
            <b className="block">{order.name} · {formatNumber(order.credits)} lượt</b>
            <small className="block text-[13.5px] text-mut">Dùng trong {order.days} ngày kể từ lúc xác nhận</small>
          </span>
          <b className="tabular shrink-0 text-[20px] text-strong">{formatMoney(order.price)}</b>
        </div>
        <div className="text-[15px]">
          <Row label="Nội dung chuyển khoản"><span className="rounded-lg bg-warn-bg px-2 py-0.5 font-semibold text-warn">{order.code}</span></Row>
          <Row label="Người mua">{order.user.name}{order.user.handle && <small className="block text-[13px] font-normal text-mut">{order.user.handle}</small>}</Row>
          <Row label="Mở mã QR lúc">{timeOf(order.createdAt)}</Row>
          <Row label="Báo đã chuyển">{order.sentAt ? timeOf(order.sentAt) : "Chưa bấm"}</Row>
          <Row label="Lượt còn hiện tại">{credit ? (credit.unlimited ? "Không giới hạn" : `${credit.freeLeft} miễn phí · ${formatNumber(credit.paidLeft)} đã mua`) : "…"}</Row>
        </div>
        {rejecting ? (
          <Input label="Lý do (người mua sẽ thấy)" value={reason} maxLength={255} autoFocus placeholder="Ví dụ: Chưa thấy tiền vào với nội dung này" onChange={(e) => setReason(e.target.value)} error={reject.errorOf("reason")} />
        ) : (
          <Note>Chỉ xác nhận khi đã thấy {formatMoney(order.price)} vào tài khoản với đúng nội dung <b className="text-ink">{order.code}</b>. Xác nhận rồi thì cộng lượt ngay, chuông của {order.user.name} báo.</Note>
        )}
      </div>
    </ActionSheet>
  );
}

const toNumber = (text: string) => (text.trim() === "" ? NaN : Number(text));

/** Thêm hoặc sửa một gói. Tắt Đang bán là ẩn gói, đơn cũ vẫn giữ. Gói chưa ai mua thì xóa được. */
export function PlanDialog({ plan, onClose }: { plan: AiPlanDto | null; onClose: () => void }) {
  const [form, setForm] = useState({ name: plan?.name ?? "", credits: String(plan?.credits ?? 100), price: plan?.price ?? 0, days: String(plan?.days ?? 30), isActive: plan?.isActive ?? true });
  const body = { name: form.name, credits: toNumber(form.credits), price: form.price, days: toNumber(form.days), isActive: form.isActive };
  const save = useAction(() => (plan ? api.patch(`/admin/ai-plans/${plan.id}`, body) : api.post("/admin/ai-plans", body)), { done: plan ? "Đã lưu gói" : "Đã thêm gói", onDone: onClose });
  const [asking, setAsking] = useState(false);
  const remove = useAction(() => api.delete(`/admin/ai-plans/${plan!.id}`), { done: "Đã xóa gói", onDone: onClose });
  return (
    <Dialog title={plan ? `Sửa ${plan.name}` : "Thêm gói"} onClose={onClose}>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
        <Input label="Tên gói" value={form.name} maxLength={60} placeholder="Ví dụ: Gói Vừa" onChange={(e) => setForm({ ...form, name: e.target.value })} error={save.errorOf("name")} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Số lượt" type="number" inputMode="numeric" min={1} value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} error={save.errorOf("credits")} />
          <MoneyInput label="Giá" value={form.price} onValue={(price) => setForm({ ...form, price })} error={save.errorOf("price")} />
        </div>
        <Input label="Dùng trong (ngày kể từ lúc cộng)" type="number" inputMode="numeric" min={1} value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} error={save.errorOf("days")}
          hint="Hết hạn mà chưa dùng hết thì phần còn lại mất." />
        <label className="flex items-start gap-3 rounded-xl bg-soft px-3.5 py-3">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="mt-1 size-5 accent-primary" />
          <span><b className="block">Đang bán</b><small className="text-[13.5px] text-mut">Bỏ chọn thì người dùng không thấy gói này. Đơn cũ vẫn giữ.</small></span>
        </label>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="submit" disabled={save.pending || !form.name.trim() || !form.price}>{save.pending ? "Đang lưu…" : plan ? "Lưu gói" : "Thêm gói"}</Button>
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          {plan && (asking ? (
            <Button variant="danger" className="ml-auto" disabled={remove.pending} onClick={() => remove.run()}>Xóa hẳn</Button>
          ) : (
            <Button variant="dangerGhost" className="ml-auto" onClick={() => setAsking(true)}><Trash2 aria-hidden />Xóa</Button>
          ))}
        </div>
      </form>
    </Dialog>
  );
}

/** Tài khoản nhận tiền: app dựng mã QR chuẩn VietQR từ đây cho từng đơn. */
export function BankDialog({ bank, onClose }: { bank: AiBank | null; onClose: () => void }) {
  const [form, setForm] = useState<AiBank>(bank ?? { bin: "", account: "", holder: "" });
  const save = useAction(() => api.put("/admin/ai-billing", { bank: form }), { done: "Đã lưu tài khoản nhận tiền", onDone: onClose });
  return (
    <Dialog title="Tài khoản nhận tiền" onClose={onClose}>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
        <Select label="Ngân hàng" value={form.bin} onChange={(e) => setForm({ ...form, bin: e.target.value })} error={save.errorOf("bank.bin")}>
          <option value="">Chọn ngân hàng</option>
          {BANKS.map((b) => <option key={b.bin} value={b.bin}>{b.name}</option>)}
        </Select>
        <Input label="Số tài khoản" inputMode="numeric" autoComplete="off" value={form.account} onChange={(e) => setForm({ ...form, account: e.target.value })} error={save.errorOf("bank.account")} />
        <Input label="Tên chủ tài khoản" autoComplete="off" value={form.holder} placeholder="NGUYEN VAN A" onChange={(e) => setForm({ ...form, holder: e.target.value })} error={save.errorOf("bank.holder")}
          hint="Viết như app ngân hàng hiện. App tự đổi sang chữ in hoa không dấu." />
        <Note>Lưu xong, mở thử màn Gói AI bằng một tài khoản người dùng và quét mã QR bằng app ngân hàng: phải ra đúng tên chủ tài khoản này.</Note>
        <div className="flex gap-2.5">
          <Button type="submit" disabled={save.pending || !form.bin || !form.account.trim() || !form.holder.trim()}>{save.pending ? "Đang lưu…" : "Lưu"}</Button>
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
        </div>
      </form>
    </Dialog>
  );
}
