"use client";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Info, Plus } from "lucide-react";
import { useState } from "react";
import { Columns, Page, SectionHead } from "@/components/page";
import { Button, TextButton } from "@/components/ui/button";
import { LoadError, Loading } from "@/components/ui/empty";
import { Input } from "@/components/ui/field";
import { Tag } from "@/components/ui/tag";
import { api } from "@/lib/api";
import { bankName } from "@/lib/banks";
import { cn } from "@/lib/cn";
import { formatMoney, formatNumber } from "@/lib/money";
import type { AdminAiOrder, AdminAiOverview, AiPlanDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { AccountModal } from "./account-detail";
import { BankDialog, OrderSheet, PlanDialog } from "./ai-plan-dialogs";

const ROW = "flex w-full items-center gap-3 rounded-2xl px-2 py-3 text-left transition-colors hover:bg-soft";

/** "10 phút trước", "2 giờ trước", "3 ngày trước". */
function ago(iso: string, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} giờ trước`;
  return `${Math.round(minutes / 1440)} ngày trước`;
}

function Avatar({ name }: { name: string }) {
  return <span aria-hidden className="accent-bg grid size-10 shrink-0 place-items-center rounded-full text-[16px] font-bold text-white">{name.trim().charAt(0).toUpperCase() || "?"}</span>;
}

/** Hai dòng: người mua và nội dung chuyển khoản; gói, giá và lúc báo chuyển. Màn rộng có thêm nút Xác nhận. */
function OrderRow({ order, onOpen }: { order: AdminAiOrder; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className={ROW}>
        <Avatar name={order.user.name} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <b className="min-w-0 truncate">{order.user.name}</b>
            <small className="hidden truncate text-[13.5px] text-mut sm:inline">{order.user.handle}</small>
          </span>
          <small className="block truncate text-[13.5px] text-mut">{order.name} · {formatNumber(order.credits)} lượt · {formatMoney(order.price)} · {ago(order.sentAt ?? order.createdAt)}</small>
        </span>
        <span className="shrink-0 rounded-lg bg-warn-bg px-2 py-1 text-[13.5px] font-semibold whitespace-nowrap text-warn">{order.code}</span>
        <span className="accent-bg hidden shrink-0 rounded-xl px-3.5 py-2 text-[14.5px] font-semibold text-white sm:inline">Xác nhận</span>
      </button>
    </li>
  );
}

/** Đơn chờ admin xác nhận. Bên dưới (gập lại) là đơn chỉ mở mã QR mà chưa báo chuyển, phòng khi người dùng chuyển rồi quên bấm. */
function Waiting({ data, onOpen }: { data: AdminAiOverview; onOpen: (o: AdminAiOrder) => void }) {
  const [showOpen, setShowOpen] = useState(false);
  return (
    <section>
      <SectionHead title={<span className="flex items-center gap-2">Chờ xác nhận{data.pending.length > 0 && <Tag tone="warn">{data.pending.length}</Tag>}</span>}>
        <small className="text-[13.5px] text-mut">Mở app ngân hàng, thấy tiền vào đúng nội dung thì bấm Xác nhận</small>
      </SectionHead>
      {data.pending.length ? (
        <ul className="mt-1 divide-y divide-line">{data.pending.map((o) => <OrderRow key={o.id} order={o} onOpen={() => onOpen(o)} />)}</ul>
      ) : (
        <p className="mt-2 text-mut">Chưa có đơn nào chờ.</p>
      )}
      {data.open.length > 0 && (
        <div className="mt-3 border-t border-line pt-2">
          <TextButton onClick={() => setShowOpen(!showOpen)} aria-expanded={showOpen} className="text-left whitespace-normal">
            <ChevronDown aria-hidden className={cn("shrink-0 transition-transform", showOpen && "rotate-180")} />
            {data.open.length} đơn mở mã QR mà chưa báo đã chuyển
          </TextButton>
          {showOpen && <ul className="divide-y divide-line">{data.open.map((o) => <OrderRow key={o.id} order={o} onOpen={() => onOpen(o)} />)}</ul>}
        </div>
      )}
    </section>
  );
}

function FreeDefault({ value }: { value: number }) {
  const [text, setText] = useState(String(value));
  const n = text.trim() === "" ? NaN : Number(text);
  const save = useAction(() => api.put("/admin/ai-billing", { freeMonthly: n }), { done: "Đã lưu lượt miễn phí mỗi tháng" });
  return (
    <form noValidate data-plain className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2.5" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <Input label="Mọi người (lượt mỗi tháng)" hint="Người mới đăng ký cũng theo mức này." type="number" inputMode="numeric" min={0} max={10000} value={text} onChange={(e) => setText(e.target.value)} error={save.errorOf("freeMonthly")} />
      <Button type="submit" variant="ghost" className="mt-7" disabled={save.pending || n === value}>Lưu</Button>
    </form>
  );
}

function FreeSection({ data, onOpenUser }: { data: AdminAiOverview; onOpenUser: (id: number) => void }) {
  return (
    <section className="grid gap-3">
      <h2>Lượt miễn phí mỗi tháng</h2>
      <FreeDefault key={data.freeDefault} value={data.freeDefault} />
      <div>
        <p className="text-[14px] font-semibold text-mut">{data.custom.length ? `Đặt riêng (${data.custom.length} người)` : "Chưa đặt riêng cho ai"}</p>
        {data.custom.length > 0 && (
          <ul className="mt-1 divide-y divide-line">
            {data.custom.map((u) => (
              <li key={u.id}>
                <button type="button" onClick={() => onOpenUser(u.id)} className={ROW}>
                  <b className="min-w-0 flex-1 truncate">{u.name}</b>
                  {u.unlimited ? <Tag tone="tint">Không giới hạn</Tag> : <Tag tone={u.free ? "tint" : "mut"}>{u.free} lượt</Tag>}
                  <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="flex items-start gap-2 rounded-2xl bg-soft px-3.5 py-2.5 text-[14px] text-mut">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>Đặt riêng cho ai thì mở người đó ở mục Người dùng, tab Gói AI. Lượt miễn phí làm mới ngày 1 hằng tháng, không cộng dồn.</span>
      </p>
    </section>
  );
}

function BankSection({ data, onEdit }: { data: AdminAiOverview; onEdit: () => void }) {
  const bank = data.bank;
  return (
    <section className="grid gap-3">
      <SectionHead title="Tài khoản nhận tiền"><TextButton onClick={onEdit}>{bank ? "Sửa" : "Nhập"}</TextButton></SectionHead>
      {bank ? (
        <dl className="text-[15px]">
          {([["Ngân hàng", bankName(bank.bin)], ["Số tài khoản", bank.account], ["Chủ tài khoản", bank.holder]] as const).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-t border-line py-2.5 first:border-0"><dt className="text-mut">{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
      ) : (
        <p className="rounded-2xl bg-warn-bg px-4 py-3 text-[14.5px] text-warn">Chưa nhập nên người dùng chưa mua được gói.</p>
      )}
      <p className="flex items-start gap-2 rounded-2xl bg-soft px-3.5 py-2.5 text-[14px] text-mut">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>App tạo mã QR chuẩn VietQR từ thông tin này, kèm số tiền và nội dung riêng của từng đơn.</span>
      </p>
    </section>
  );
}

function PlansSection({ plans, onEdit }: { plans: AiPlanDto[]; onEdit: (plan: AiPlanDto | null) => void }) {
  return (
    <section>
      <SectionHead title="Các gói"><Button size="sm" onClick={() => onEdit(null)}><Plus aria-hidden />Thêm gói</Button></SectionHead>
      {plans.length ? (
        <ul className="mt-1 divide-y divide-line">
          {plans.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onEdit(p)} className={ROW}>
                <span className="min-w-0 flex-1">
                  <b className="block truncate">{p.name}{p.popular && <span className="ml-2 text-[13px] font-normal text-primary">Nhiều người chọn</span>}</b>
                  <small className="block text-[13.5px] text-mut">{formatNumber(p.credits)} lượt · {formatMoney(p.price)} · {p.days} ngày</small>
                </span>
                {p.isActive ? <Tag tone="good">Đang bán</Tag> : <Tag tone="mut">Đã ẩn</Tag>}
                <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-mut">Chưa có gói nào. Bấm Thêm gói, ví dụ 100 lượt 19.000đ dùng trong 30 ngày.</p>
      )}
    </section>
  );
}

function Recent({ orders }: { orders: AdminAiOrder[] }) {
  if (!orders.length) return null;
  return (
    <section>
      <SectionHead title="Đã xử lý gần đây"><small className="text-[13.5px] text-mut">30 ngày qua</small></SectionHead>
      <ul className="mt-1 divide-y divide-line">
        {orders.map((o) => (
          <li key={o.id} className="flex items-center gap-3 py-3">
            <Avatar name={o.user.name} />
            <span className="min-w-0 flex-1">
              <b className="block truncate">{o.user.name}</b>
              <small className="block truncate text-[13.5px] text-mut">
                {o.gift ? `Tặng ${formatNumber(o.credits)} lượt${o.note ? ` · “${o.note}”` : ""}` : `${o.name} · ${formatMoney(o.price)} · ${o.code}`}{o.status === "rejected" && o.note ? ` · ${o.note}` : ""}
              </small>
            </span>
            <small className="hidden shrink-0 text-[13px] text-mut sm:block">{o.decidedAt && ago(o.decidedAt)}</small>
            {o.status === "rejected" ? <Tag tone="danger">Từ chối</Tag> : <Tag tone="good">{o.gift ? "Đã tặng" : "Đã cộng"}</Tag>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Trang Gói AI của admin: đơn chờ xác nhận, lượt miễn phí mỗi tháng (mức chung và người đặt riêng), tài khoản nhận tiền, các gói.
 * Mọi thao tác mở modal; lượt riêng của một người đặt trong modal Người dùng, tab Gói AI.
 */
export function AiPlansScreen() {
  const overview = useQuery({ queryKey: ["admin-ai"], queryFn: () => api.get<AdminAiOverview>("/admin/ai-plans") });
  const [order, setOrder] = useState<AdminAiOrder | null>(null);
  const [plan, setPlan] = useState<AiPlanDto | null | undefined>(undefined);
  const [bankOpen, setBankOpen] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);
  const d = overview.data;
  const month = d ? Number(d.month.slice(5)) : 0;
  const subtitle = d ? `Tháng ${month}: ${d.stats.orders} đơn đã xác nhận, ${formatMoney(d.stats.revenue)} · ${formatNumber(d.stats.used)} lượt AI đã dùng` : "Đang tải";
  return (
    <Page title="Gói AI" subtitle={subtitle}>
      {!d ? (
        overview.error ? <LoadError error={overview.error} onRetry={overview.refetch} /> : <Loading rows={6} />
      ) : (
        <>
          <Waiting data={d} onOpen={setOrder} />
          <Columns className="xl:grid-cols-2">
            <FreeSection data={d} onOpenUser={setUserId} />
            <BankSection data={d} onEdit={() => setBankOpen(true)} />
          </Columns>
          <PlansSection plans={d.plans} onEdit={setPlan} />
          <Recent orders={d.recent} />
        </>
      )}
      {order && <OrderSheet order={order} onClose={() => setOrder(null)} />}
      {plan !== undefined && <PlanDialog plan={plan} onClose={() => setPlan(undefined)} />}
      {bankOpen && d && <BankDialog bank={d.bank} onClose={() => setBankOpen(false)} />}
      {userId !== null && <AccountModal id={userId} tab="ai" onClose={() => setUserId(null)} />}
    </Page>
  );
}
