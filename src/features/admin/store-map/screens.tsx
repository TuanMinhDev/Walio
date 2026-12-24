"use client";
import { useQuery } from "@tanstack/react-query";
import { Users, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card, Page, SectionHead } from "@/components/page";
import { Empty, LoadError, Loading } from "@/components/ui/empty";
import { api } from "@/lib/api";
import type { AiSettings, StoreMap } from "@/lib/types";
import { AddKeyForm, ModelPicker } from "../ai-keys-section";
import { CloudSection } from "../cloud-section";
import { PendingStores } from "../pending-stores";
import { PoolAddForm } from "../storage-pool";
import { StoreDiagram } from "./diagram";
import { KINDS, type Kind } from "./kinds";
import { StoreTable } from "./store-table";

const useStoreMap = () => useQuery({ queryKey: ["store-map"], queryFn: () => api.get<StoreMap>("/admin/store-map") });

function Stat({ icon: Icon, color, href, label, value, note }: { icon: LucideIcon; color?: string; href: string; label: string; value: string; note: string }) {
  return (
    <Card className="p-0 lg:p-0">
      <a href={href} className="flex items-center gap-3.5 rounded-[26px] p-4 hover:bg-soft lg:p-5">
        <span aria-hidden className="accent-bg grid size-11 shrink-0 place-items-center rounded-2xl text-white" style={color ? { background: color } : undefined}><Icon className="size-[22px]" /></span>
        <span className="min-w-0">
          <small className="block truncate text-[13.5px] text-mut">{label}</small>
          <b className="tabular block text-[24px] leading-tight">{value}</b>
          <small className="block text-[13px] leading-snug text-mut">{note}</small>
        </span>
      </a>
    </Card>
  );
}

function Diagram({ map }: { map: StoreMap }) {
  const waiting = map.accounts.filter((a) => a.pending).length;
  const privateCount = (nodes: { shared: boolean }[]) => `${nodes.filter((n) => !n.shared).length} riêng`;
  const freeDbs = map.databases.filter((n) => n.free).length;
  return (
    <>
      <div className="grid grid-cols-2 gap-4 *:min-w-0 md:gap-5 lg:grid-cols-4">
        <Stat icon={Users} href="/quan-tri/tai-khoan" label="Người dùng" value={String(map.accounts.length - waiting)} note={waiting ? `${waiting} người gán trước, chưa đăng ký` : "Đã đăng ký"} />
        <Stat icon={KINDS.db.icon} color={KINDS.db.color} href="/quan-tri/kho-db" label="Kho DB" value={String(map.databases.length)} note={`1 chung, ${privateCount(map.databases.filter((n) => !n.free))}${freeDbs ? `, ${freeDbs} còn trống` : ""}`} />
        <Stat icon={KINDS.images.icon} color={KINDS.images.color} href="/quan-tri/kho-anh" label="Kho ảnh" value={String(map.images.filter((n) => !n.missing).length)} note={map.images.some((n) => n.shared && !n.missing) ? `1 chung, ${privateCount(map.images)}` : `Chưa cài kho chung, ${privateCount(map.images)}`} />
        <Stat icon={KINDS.ai.icon} color={KINDS.ai.color} href="/quan-tri/kho-key" label="Key dùng được" value={`${map.keys.filter((k) => k.state === "ready").length}/${map.keys.length}`} note={`${map.keys.filter((k) => k.shared).length} chung, ${privateCount(map.keys)}`} />
      </div>
      <section>
        <SectionHead title="Tài khoản nào dùng DB, kho ảnh, key nào" />
        <p className="mt-1 mb-4 text-[14.5px] text-mut">Mỗi tài khoản có đường nối tới DB chứa sổ, tới kho ảnh và tới các key đang dùng. Ô viền đứt là người được gán trước, chưa đăng ký.</p>
        <p className="mb-2 text-[13.5px] font-medium text-primary sm:hidden">Vuốt ngang để xem hết sơ đồ.</p>
        {map.accounts.length ? <StoreDiagram map={map} /> : <Empty title="Chưa có tài khoản nào" text="Có người đăng ký thì sơ đồ sẽ hiện ở đây." />}
      </section>
    </>
  );
}

/** Màn Sơ đồ của admin: tài khoản nối tới DB, kho ảnh và key. Bấm một người rồi Mở trang chi tiết để sang trang của người đó. */
export function DiagramScreen() {
  const map = useStoreMap();
  return (
    <Page title="Sơ đồ" subtitle="Tài khoản nào đang dùng DB nào, kho ảnh nào, key nào">
      {map.data ? <Diagram map={map.data} /> : map.error ? <LoadError error={map.error} onRetry={map.refetch} /> : <Loading rows={8} />}
    </Page>
  );
}

/** Model Gemini dùng cho mọi key. Nằm dưới bảng key. */
function ModelSection() {
  const settings = useQuery({ queryKey: ["ai-settings"], queryFn: () => api.get<AiSettings>("/admin/ai-keys") });
  return <section>{settings.data ? <ModelPicker key={settings.data.model} settings={settings.data} /> : <p className="text-mut">{settings.error?.message ?? "Đang tải…"}</p>}</section>;
}

const KEY_NOTE = "Key thêm ở đây vào nhóm key chung, dùng cho mọi tài khoản chưa có key riêng. Key riêng của một người thì thêm trong tài khoản của họ.";
const POOL_NOTE = "Bỏ sẵn link các DB trống. Ai đăng ký mà chưa được gán trước sẽ nhận lần lượt một DB trống làm DB riêng; hết DB trống thì dùng DB 1 chung.";
const DB_NOTE = "Người đã đăng ký thì mở một DB ở bảng rồi chuyển người vào, hoặc đổi trong mục Người dùng. Ở đây gán sẵn DB cho một người chưa đăng ký.";
function AddDatabase() {
  return (
    <div className="grid gap-5">
      <div>
        <h3 className="font-semibold">Thêm DB trống vào kho tự cấp</h3>
        <p className="mt-1 mb-3 text-[14.5px] text-mut">{POOL_NOTE}</p>
        <PoolAddForm />
      </div>
      <div className="border-t border-line pt-4">
        <p className="mb-3 text-[14.5px] text-mut">{DB_NOTE}</p>
        <PendingStores />
      </div>
    </div>
  );
}
const STORES: Record<Kind, { title: string; subtitle: string; addForm: (map: StoreMap) => ReactNode; below?: ReactNode }> = {
  db: { title: "Kho DB", subtitle: "Các DB chứa sổ thu chi, đặt tên DB 1, DB 2 theo thứ tự", addForm: () => <AddDatabase /> },
  ai: {
    title: "Kho key", subtitle: "Các key Gemini cho Nói, Chụp hóa đơn và Trợ lý, đặt tên Key 1, Key 2 theo thứ tự", below: <ModelSection />,
    addForm: (map) => <><p className="mb-3 text-[14.5px] text-mut">{KEY_NOTE}</p><AddKeyForm count={map.keys.length} /></>,
  },
  images: { title: "Kho ảnh", subtitle: "Các tài khoản Cloudinary lưu ảnh, đặt tên Ảnh 1, Ảnh 2 theo thứ tự", addForm: () => <CloudSection /> },
};

/** Màn của một kho: bảng các kho đã đánh số, nút Thêm ở góc trên phải, bấm một dòng để xem ai đang dùng. */
export function StoreScreen({ kind }: { kind: Kind }) {
  const map = useStoreMap();
  const { title, subtitle, addForm, below } = STORES[kind];
  return (
    <Page title={title} subtitle={subtitle}>
      {map.data ? <StoreTable map={map.data} kind={kind} addForm={addForm(map.data)} /> : map.error ? <LoadError error={map.error} onRetry={map.refetch} /> : <Loading rows={5} />}
      {below}
    </Page>
  );
}
