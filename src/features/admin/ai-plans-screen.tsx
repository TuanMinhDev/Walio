"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, ExternalLink, Info, Plus } from "lucide-react";
import { useState } from "react";
import { Columns, Page, SectionHead } from "@/components/page";
import { Sticker } from "@/components/sticker";
import { Button, TextButton, TextLink } from "@/components/ui/button";
import { LoadError, Loading } from "@/components/ui/empty";
import { Switch } from "@/components/ui/switch";
import { Tag } from "@/components/ui/tag";
import { useToast } from "@/components/ui/toast";
import { planTitle } from "@/lib/ai-plans";
import { api } from "@/lib/api";
import { bankName } from "@/lib/banks";
import { cn } from "@/lib/cn";
import { formatMoney, formatNumber } from "@/lib/money";
import { TIER_NAMES, TIERS } from "@/lib/plans";
import type { AdminAiOrder, AdminAiOverview, AiOrderDto, AiPlanDto } from "@/lib/types";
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

/** Gói thành viên ghi lượt AI mỗi tháng; gói lượt AI cũ ghi số lượt mua. */
const orderWhat = (o: Pick<AiOrderDto, "name" | "tier" | "credits">) => (o.tier ? o.name : `${o.name} · ${formatNumber(o.credits)} lượt`);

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
          <small className="block truncate text-[13.5px] text-mut">{orderWhat(order)} · {formatMoney(order.price)} · {ago(order.sentAt ?? order.createdAt)}</small>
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

/** Số người theo từng gói đang còn hạn, và người đặt lượt AI riêng. */
function MembersSection({ data, onOpenUser }: { data: AdminAiOverview; onOpenUser: (id: number) => void }) {
  const m = data.members;
  const cells = [...TIERS.map((t) => [TIER_NAMES[t], m[t]] as const), ["Hết hạn", m.expired] as const];
  return (
    <section className="grid gap-3">
      <h2>Người dùng theo gói</h2>
      <ul className="grid grid-cols-4 gap-2">
        {cells.map(([label, n]) => (
          <li key={label} className="grid justify-items-center rounded-2xl bg-soft px-2 py-3">
            <b className="tabular text-[22px] leading-tight text-strong">{formatNumber(n)}</b>
            <small className="text-[13px] text-mut">{label}</small>
          </li>
        ))}
      </ul>
      {m.trial > 0 && <p className="text-[14px] text-mut">Trong số đó {formatNumber(m.trial)} người đang dùng thử Pro.</p>}
      <div>
        <p className="text-[14px] font-semibold text-mut">{data.custom.length ? `Đặt lượt AI riêng (${data.custom.length} người)` : "Chưa đặt lượt AI riêng cho ai"}</p>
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
        <span>Tặng gói hay đặt lượt AI riêng cho ai thì mở người đó ở mục Người dùng, tab Gói. Lượt AI của gói làm mới ngày 1 hằng tháng, không cộng dồn.</span>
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

/**
 * Công tắc phần gói Plus, Pro, Max trên trang Bảng giá công khai. Bấm là đổi ngay, lỗi thì trả về như cũ.
 * Giá trên trang đó lấy thẳng từ các gói đang bán bên dưới.
 */
function PricingSection({ show }: { show: boolean }) {
  const queries = useQueryClient();
  const toast = useToast();
  const save = useAction(async (next: boolean) => {
    queries.setQueryData<AdminAiOverview>(["admin-ai"], (d) => d && { ...d, showPricingTiers: next });
    try {
      await api.put("/admin/pricing", { showTiers: next });
    } catch (error) {
      queries.setQueryData<AdminAiOverview>(["admin-ai"], (d) => d && { ...d, showPricingTiers: !next });
      throw error;
    }
    return next;
  }, { onDone: (next) => toast(next ? "Trang Bảng giá đã hiện giá gói" : "Trang Bảng giá đã ẩn giá gói", "success") });
  return (
    <section className="grid gap-3">
      <SectionHead title="Trang Bảng giá">
        <TextLink href="/bang-gia" target="_blank" rel="noopener noreferrer">Mở trang<ExternalLink aria-hidden /></TextLink>
      </SectionHead>
      <div className={cn("flex items-center gap-3 rounded-2xl px-4 py-3.5 transition-colors", show ? "bg-tint" : "bg-soft")}>
        <Sticker name="ui-calendar" size={34} />
        <span className="min-w-0 flex-1">
          <b className="block">Hiện giá gói Plus, Pro, Max</b>
          <small className="block text-[13.5px] text-mut">{show ? "Đang hiện trên trang" : "Đang ẩn, trang chỉ còn Mua dài hạn"}</small>
        </span>
        <Switch checked={show} onChange={(next) => save.run(next)} disabled={save.pending} label="Hiện giá gói Plus, Pro, Max trên trang Bảng giá" />
      </div>
      <p className="flex items-start gap-2 rounded-2xl bg-soft px-3.5 py-2.5 text-[14px] text-mut">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>Giá trên trang lấy từ các gói đang bán ở mục Các gói. Sửa giá hay ẩn một gói là trang đổi theo ngay. Chỉ ẩn trên trang Bảng giá, người dùng vẫn mua gói trong app.</span>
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
                  <b className="block truncate">{planTitle(p.name, p.days)}{p.popular && <span className="ml-2 text-[13px] font-normal text-primary">Nhiều người chọn</span>}</b>
                  <small className="block text-[13.5px] text-mut">
                    {p.tier ? `${TIER_NAMES[p.tier]} · ${formatNumber(p.credits)} lượt AI mỗi tháng` : `Gói lượt AI cũ · ${formatNumber(p.credits)} lượt`} · {formatMoney(p.price)} · {p.days} ngày
                  </small>
                </span>
                {p.isActive && p.tier ? <Tag tone="good">Đang bán</Tag> : <Tag tone="mut">{p.tier ? "Đã ẩn" : "Không bán nữa"}</Tag>}
                <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-mut">Chưa có gói nào. Bấm Thêm gói, ví dụ Plus 70.000đ dùng 30 ngày.</p>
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
                {o.gift ? `Tặng ${o.tier ? `gói ${TIER_NAMES[o.tier]} ${o.days} ngày` : `${formatNumber(o.credits)} lượt`}${o.note ? ` · “${o.note}”` : ""}` : `${o.name} · ${formatMoney(o.price)} · ${o.code}`}{o.status === "rejected" && o.note ? ` · ${o.note}` : ""}
              </small>
            </span>
            <small className="hidden shrink-0 text-[13px] text-mut sm:block">{o.decidedAt && ago(o.decidedAt)}</small>
            {o.status === "rejected" ? <Tag tone="danger">Từ chối</Tag> : <Tag tone="good">{o.gift ? "Đã tặng" : o.tier ? "Đã kích hoạt" : "Đã cộng"}</Tag>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Trang Gói của admin: đơn chờ xác nhận, số người theo gói (và người đặt lượt AI riêng), tài khoản nhận tiền, các gói đang bán.
 * Mọi thao tác mở modal; tặng gói hay lượt AI riêng của một người làm trong modal Người dùng, tab Gói.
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
    <Page title="Gói" subtitle={subtitle}>
      {!d ? (
        overview.error ? <LoadError error={overview.error} onRetry={overview.refetch} /> : <Loading rows={6} />
      ) : (
        <>
          <Waiting data={d} onOpen={setOrder} />
          <Columns className="xl:grid-cols-2">
            <MembersSection data={d} onOpenUser={setUserId} />
            <BankSection data={d} onEdit={() => setBankOpen(true)} />
          </Columns>
          <Columns className="xl:grid-cols-[1.45fr_1fr]">
            <PlansSection plans={d.plans} onEdit={setPlan} />
            <PricingSection show={d.showPricingTiers} />
          </Columns>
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
