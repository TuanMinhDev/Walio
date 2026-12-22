"use client";
import { useDeferredValue, useState } from "react";
import { Page } from "@/components/page";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Empty, LoadError, Loading } from "@/components/ui/empty";
import { useMediaQuery } from "@/lib/use-media-query";
import { DayList } from "./day-list";
import { FilterBar } from "./filter-bar";
import { TransactionDetail } from "./transaction-detail";
import { NO_FILTERS, useTransactions, type Filters } from "./use-transactions";

export function TransactionsScreen({ initial }: { initial: Partial<Filters> }) {
  const [filters, setFilters] = useState<Filters>({ ...NO_FILTERS, ...initial });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const wide = useMediaQuery("(min-width: 80rem)");
  const { data, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useTransactions(useDeferredValue(filters));

  const items = data?.pages.flatMap((p) => p.items) ?? [];
  const dayTotals = Object.assign({}, ...(data?.pages.map((p) => p.dayTotals) ?? []));
  const total = data?.pages[0].total ?? 0;
  // Máy tính luôn có ô chi tiết, mặc định là giao dịch đầu. Điện thoại mở hộp thoại khi bấm.
  const chosen = items.find((t) => t.id === selectedId);
  const selected = chosen ?? (wide ? items[0] : undefined);
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);

  return (
    <Page title="Giao dịch" subtitle={data ? `${total} giao dịch${filtered ? " khớp bộ lọc" : " trong sổ"}` : "Đang tải"}>
      <FilterBar value={filters} onChange={setFilters} />
      {error && !data ? <LoadError error={error} onRetry={refetch} /> : !data ? <Loading rows={8} /> : !items.length ? (
        filtered
          ? <Empty title="Không có giao dịch nào khớp" text="Thử bớt từ khóa hoặc bỏ bộ lọc."><Button variant="ghost" onClick={() => setFilters(NO_FILTERS)}>Bỏ bộ lọc</Button></Empty>
          : <Empty title="Chưa có giao dịch nào" text="Khoản đầu tiên bạn ghi sẽ hiện ở đây."><ButtonLink href="/giao-dich/them">Thêm giao dịch</ButtonLink></Empty>
      ) : (
        <div className="grid items-start gap-x-14 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <DayList items={items} dayTotals={dayTotals} selectedId={selected?.id} onSelect={setSelectedId} />
            {hasNextPage && (
              <Button variant="ghost" className="mx-auto mt-4 flex" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
                {isFetchingNextPage ? "Đang tải…" : "Xem các ngày trước đó"}
              </Button>
            )}
          </div>
          {wide && selected && <aside className="sticky top-6 rounded-[18px] bg-soft p-6"><TransactionDetail key={selected.id} transaction={selected} onDeleted={() => setSelectedId(null)} /></aside>}
        </div>
      )}
      {!wide && chosen && (
        <Dialog title="Chi tiết giao dịch" onClose={() => setSelectedId(null)}>
          <TransactionDetail transaction={chosen} onDeleted={() => setSelectedId(null)} />
        </Dialog>
      )}
    </Page>
  );
}
