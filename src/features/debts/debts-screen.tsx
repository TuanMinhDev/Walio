"use client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Columns, Page, SectionHead } from "@/components/page";
import { Button } from "@/components/ui/button";
import { LoadError, Loading } from "@/components/ui/empty";
import { formatMoney } from "@/lib/money";
import type { DebtDirection, DebtDto, DebtList } from "@/lib/types";
import { DebtCard } from "./debt-card";
import { DebtForm } from "./debt-form";
import { DebtDetail } from "./payment-form";
import { DEBT_TEXT, useDebts } from "./use-debts";

type View = { kind: "new"; direction: DebtDirection } | { kind: "detail" | "edit"; id: number } | null;

export function DebtsScreen() {
  const { data, error, refetch } = useDebts();
  const [view, setView] = useState<View>(null);
  const close = () => setView(null);
  // Lấy khoản nợ từ danh sách mới nhất, để hộp chi tiết đổi theo ngay sau mỗi lần ghi.
  const selected = view && view.kind !== "new" ? data?.items.find((d) => d.id === view.id) : undefined;
  return (
    <Page title="Khoản nợ" subtitle={data ? `Bạn đang nợ ${formatMoney(data.borrowed)}, người khác nợ bạn ${formatMoney(data.lent)}` : "Đang tải"}>
      {!data ? error ? <LoadError error={error} onRetry={refetch} /> : <Loading /> : (
        <Columns className="lg:grid-cols-2">
          {(["borrowed", "lent"] as const).map((direction) => <Group key={direction} direction={direction} list={data} onView={setView} />)}
        </Columns>
      )}
      {view?.kind === "new" && <DebtForm direction={view.direction} onClose={close} />}
      {view?.kind === "detail" && selected && <DebtDetail debt={selected} onEdit={() => setView({ kind: "edit", id: selected.id })} onClose={close} />}
      {view?.kind === "edit" && selected && <DebtForm direction={selected.direction} debt={selected} onClose={close} />}
    </Page>
  );
}

function Group({ direction, list, onView }: { direction: DebtDirection; list: DebtList; onView: (view: View) => void }) {
  const text = DEBT_TEXT[direction];
  const items = list.items.filter((d) => d.direction === direction);
  const open = items.filter((d) => !d.isSettled);
  const settled = items.filter((d) => d.isSettled);
  const rows = (debts: DebtDto[]) => debts.map((d) => <li key={d.id}><DebtCard debt={d} onOpen={() => onView({ kind: "detail", id: d.id })} /></li>);
  return (
    <section>
      <SectionHead title={text.title}><b className="tabular text-[19px]">{formatMoney(list[direction])}</b></SectionHead>
      {!open.length && <p className="mt-3 text-mut">{direction === "borrowed" ? "Bạn không nợ ai." : "Không ai đang nợ bạn."}</p>}
      <ul className="mt-2 grid gap-1">{rows(open)}</ul>
      <Button variant="ghost" className="mt-4 w-full" onClick={() => onView({ kind: "new", direction })}><Plus aria-hidden />{text.add}</Button>
      {settled.length > 0 && (
        <details className="mt-4 border-t border-line pt-3">
          <summary className="cursor-pointer text-[14.5px] font-medium text-mut">Đã trả xong ({settled.length})</summary>
          <ul className="mt-2 grid gap-1">{rows(settled)}</ul>
        </details>
      )}
    </section>
  );
}
