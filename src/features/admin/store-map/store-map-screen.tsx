"use client";
import { useQuery } from "@tanstack/react-query";
import { Users, type LucideIcon } from "lucide-react";
import { Card, Page, SectionHead } from "@/components/page";
import { Empty, LoadError, Loading } from "@/components/ui/empty";
import { api } from "@/lib/api";
import type { StoreMap } from "@/lib/types";
import { StoreDiagram } from "./diagram";
import { KIND_ORDER, KINDS } from "./kinds";
import { StoreList } from "./store-list";

function Stat({ icon: Icon, color, label, value, note }: { icon: LucideIcon; color?: string; label: string; value: string; note: string }) {
  return (
    <Card className="flex items-center gap-3.5 p-4 lg:p-5">
      <span aria-hidden className="accent-bg grid size-11 shrink-0 place-items-center rounded-2xl text-white" style={color ? { background: color } : undefined}><Icon className="size-[22px]" /></span>
      <span className="min-w-0">
        <small className="block truncate text-[13.5px] text-mut">{label}</small>
        <b className="tabular block text-[24px] leading-tight">{value}</b>
        <small className="block text-[13px] leading-snug text-mut">{note}</small>
      </span>
    </Card>
  );
}

function Content({ map }: { map: StoreMap }) {
  const waiting = map.accounts.filter((a) => a.pending).length;
  const keys = map.keyGroups.flatMap((g) => g.keys);
  const privateCount = (nodes: { shared: boolean }[]) => `${nodes.filter((n) => !n.shared).length} kho riêng`;
  return (
    <>
      <div className="grid grid-cols-2 gap-4 *:min-w-0 lg:grid-cols-4 md:gap-5">
        <Stat icon={Users} label="Tài khoản" value={String(map.accounts.length - waiting)} note={waiting ? `${waiting} người gán trước, chưa đăng ký` : "Đã đăng ký"} />
        <Stat icon={KINDS.db.icon} color={KINDS.db.color} label="Kho dữ liệu" value={String(map.databases.length)} note={`1 DB chung, ${privateCount(map.databases)}`} />
        <Stat icon={KINDS.images.icon} color={KINDS.images.color} label="Kho ảnh" value={String(map.images.filter((n) => !n.missing).length)} note={map.images[0].missing ? "Chưa cài kho chung" : `1 kho chung, ${privateCount(map.images)}`} />
        <Stat icon={KINDS.ai.icon} color={KINDS.ai.color} label="Khóa AI dùng được" value={`${keys.filter((k) => k.state === "ready").length}/${keys.length}`} note={`${map.keyGroups.length} nhóm khóa`} />
      </div>
      <section>
        <SectionHead title="Sơ đồ: tài khoản nào dùng kho nào" />
        <p className="mt-1 mb-4 text-[14.5px] text-mut">Mỗi tài khoản có ba đường nối: tới DB chứa sổ, tới kho ảnh và tới nhóm khóa AI. Ô viền đứt là người được gán trước, chưa đăng ký.</p>
        <p className="mb-2 text-[13.5px] font-medium text-primary sm:hidden">Vuốt ngang để xem hết sơ đồ.</p>
        {map.accounts.length ? <StoreDiagram map={map} /> : <Empty title="Chưa có tài khoản nào" text="Có người đăng ký thì sơ đồ sẽ hiện ở đây." />}
      </section>
      <div className="grid items-start gap-4 *:min-w-0 md:gap-5 xl:grid-cols-3">
        {KIND_ORDER.map((kind) => <StoreList key={kind} map={map} kind={kind} />)}
      </div>
    </>
  );
}

/** Màn Kho của admin: sơ đồ tài khoản nối tới DB, kho ảnh, khóa AI, rồi danh sách từng loại kho. */
export function StoreMapScreen() {
  const map = useQuery({ queryKey: ["store-map"], queryFn: () => api.get<StoreMap>("/admin/store-map") });
  return (
    <Page title="Kho" subtitle="Kho dữ liệu, kho ảnh, kho khóa AI và tài khoản nào đang dùng kho nào">
      {map.data ? <Content map={map.data} /> : map.error ? <LoadError error={map.error} onRetry={map.refetch} /> : <Loading rows={8} />}
    </Page>
  );
}
