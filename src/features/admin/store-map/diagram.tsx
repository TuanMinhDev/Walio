"use client";
import { useState } from "react";
import { cn } from "@/lib/cn";
import Link from "next/link";
import type { StoreMap, StoreNode } from "@/lib/types";
import { countText, detailOf, KIND_ORDER, KINDS, nodesOf, targetsOf, type Kind } from "./kinds";

const ROW = 52;
const GAP = 8;
const HEAD = 30;
const GROUP_GAP = 16;
const BOX = "absolute inset-x-0 flex items-center gap-2.5 rounded-2xl bg-white px-3 text-left ring-1 ring-line/70 transition-[opacity,box-shadow] duration-200";

type Placed = { node: StoreNode; kind: Kind; y: number };

/** Chỗ đặt các ô: tài khoản một cột bên trái, ba nhóm kho xếp dọc bên phải. Cột ngắn hơn được canh giữa theo chiều dọc. */
function layout(map: StoreMap) {
  const stores: Placed[] = [];
  const heads: { kind: Kind; y: number }[] = [];
  let y = 0;
  for (const kind of KIND_ORDER) {
    heads.push({ kind, y });
    y += HEAD;
    for (const node of nodesOf(map, kind)) {
      stores.push({ node, kind, y });
      y += ROW + GAP;
    }
    y += GROUP_GAP - GAP;
  }
  const right = y - GROUP_GAP;
  const left = Math.max(0, map.accounts.length * (ROW + GAP) - GAP);
  const height = Math.max(left, right);
  return { stores, heads, height, leftTop: (height - left) / 2, rightTop: (height - right) / 2 };
}

const subOf = (node: StoreNode, kind: Kind) =>
  `${detailOf(node, kind)} · ${node.free ? (node.poolId ? "Còn trống, sẽ tự cấp" : "Chưa ai dùng, sẽ tự cấp") : `${node.missing ? "" : node.shared ? "Chung · " : "Riêng · "}${countText(node.accounts)}`}`;

/**
 * Sơ đồ nối mỗi tài khoản tới DB, kho ảnh và các key nó đang dùng.
 * Rê chuột hoặc bấm vào một ô để chỉ làm nổi các đường nối của ô đó; bấm lần nữa để bỏ chọn.
 */
export function StoreDiagram({ map }: { map: StoreMap }) {
  const [pinned, setPinned] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const active = hover ?? pinned;
  const { stores, heads, height, leftTop, rightTop } = layout(map);
  const centerOf = new Map(stores.map((s) => [s.node.id, rightTop + s.y + ROW / 2]));
  const links = map.accounts.flatMap((account, i) =>
    KIND_ORDER.flatMap((kind) => targetsOf(account, kind).map((to) => ({ key: `${account.id}-${to}`, kind, from: account.id, to, y1: leftTop + i * (ROW + GAP) + ROW / 2, y2: centerOf.get(to)! }))),
  );
  const lit = (id: string) => !active || active === id || links.some((l) => (l.from === active && l.to === id) || (l.to === active && l.from === id));
  const events = (id: string) => ({
    onMouseEnter: () => setHover(id),
    onMouseLeave: () => setHover(null),
    onFocus: () => setHover(id),
    onBlur: () => setHover(null),
    onClick: () => setPinned(pinned === id ? null : id),
    "aria-pressed": pinned === id,
  });
  const chosen = map.accounts.find((a) => a.id === active);
  /** "DB 2 (máy-chủ/tên)" cho dòng chữ bên dưới; không dùng kho nào thì ghi rõ. */
  const named = (kind: Kind, ids: string[]) =>
    ids.map((id) => nodesOf(map, kind).find((n) => n.id === id)).filter((n) => n && !n.missing).map((n) => `${n!.name} (${detailOf(n!, kind)})`).join(", ") || "chưa có";

  return (
    <div>
      <div className="no-scrollbar -mx-2 overflow-x-auto px-2 py-1">
        <div className="grid min-w-[640px] grid-cols-[minmax(0,1fr)_minmax(80px,0.45fr)_minmax(0,1.1fr)]" style={{ height }}>
          <div className="relative">
            {map.accounts.map((account, i) => (
              <button key={account.id} type="button" {...events(account.id)} style={{ top: leftTop + i * (ROW + GAP), height: ROW }}
                className={cn(BOX, !lit(account.id) && "opacity-30", pinned === account.id && "shadow-[0_0_0_2px_var(--primary)]", account.pending && "border border-dashed border-field bg-soft ring-0")}>
                <span aria-hidden className={cn("grid size-8 shrink-0 place-items-center rounded-full text-[14px] font-bold", account.pending ? "bg-line text-mut" : "accent-bg text-white")}>
                  {account.name.replace("@", "").charAt(0).toUpperCase() || "?"}
                </span>
                <span className="min-w-0">
                  <b className="block truncate text-[14.5px] leading-tight">{account.name}</b>
                  <small className="block truncate text-[12.5px] text-mut">{account.handle}</small>
                </span>
              </button>
            ))}
          </div>
          <svg aria-hidden viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="h-full w-full">
            {links.map((l) => {
              const on = !active || l.from === active || l.to === active;
              return <path key={l.key} d={`M0,${l.y1} C50,${l.y1} 50,${l.y2} 100,${l.y2}`} fill="none" stroke={KINDS[l.kind].color} strokeWidth={on && active ? 2.5 : 2}
                strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={on ? (active ? 1 : 0.55) : 0.08} className="transition-opacity duration-200" />;
            })}
          </svg>
          <div className="relative">
            {heads.map(({ kind, y }) => {
              const { title, color, icon: Icon } = KINDS[kind];
              return (
                <p key={kind} style={{ top: rightTop + y, height: HEAD }} className="absolute inset-x-0 flex items-center gap-2 text-[13px] font-semibold tracking-wide text-mut uppercase">
                  <span aria-hidden className="h-[3px] w-5 rounded-full" style={{ background: color }} /><Icon aria-hidden className="size-4" style={{ color }} />{title}
                </p>
              );
            })}
            {stores.map(({ node, kind, y }) => {
              const { color, icon: Icon } = KINDS[kind];
              return (
                <button key={node.id} type="button" {...events(node.id)} style={{ top: rightTop + y, height: ROW }}
                  className={cn(BOX, !lit(node.id) && "opacity-30", pinned === node.id && "shadow-[0_0_0_2px_var(--primary)]", node.missing && "border border-dashed border-field bg-soft ring-0")}>
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-[10px] text-white" style={{ background: node.missing ? "#9aa8aa" : color }}><Icon className="size-[17px]" /></span>
                  <span className="min-w-0">
                    <b className="block truncate text-[14.5px] leading-tight">{node.name}</b>
                    <small className="block truncate text-[12.5px] text-mut">{subOf(node, kind)}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <p role="status" className="mt-3 min-h-11 rounded-xl bg-soft px-3.5 py-2.5 text-[14.5px] text-mut">
        {chosen ? (
          <>
            <b className="text-ink">{chosen.name}</b> dùng <b className="text-ink">{named("db", [chosen.db])}</b>, kho ảnh <b className="text-ink">{named("images", [chosen.images])}</b>, key <b className="text-ink">{named("ai", chosen.ai)}</b>.
            {chosen.userId && <> <Link href={`/quan-tri/tai-khoan/${chosen.userId}`} className="font-semibold text-primary underline">Mở trang chi tiết</Link></>}
          </>
        ) : active ? (
          <>Đang làm nổi các tài khoản dùng <b className="text-ink">{stores.find((s) => s.node.id === active)?.node.name}</b>.</>
        ) : (
          "Rê chuột hoặc bấm vào một tài khoản hay một kho để xem riêng các đường nối của nó."
        )}
      </p>
    </div>
  );
}
