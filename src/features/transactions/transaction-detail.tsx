"use client";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { TransactionTile } from "@/components/category-icon";
import { GOAL_KIND_TEXT, signedAmount, transactionTitle } from "@/components/transaction-row";
import { Button, ButtonLink } from "@/components/ui/button";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import { categoryLabel } from "@/lib/category-tree";
import { formatDate, formatDayTitle } from "@/lib/dates";
import type { TransactionDto, TransactionSource, TransactionType } from "@/lib/types";
import { useAction } from "@/lib/use-action";

const TYPES: Record<TransactionType, string> = { income: "Khoản thu", expense: "Khoản chi", transfer: "Chuyển ví" };
const SOURCES: Record<TransactionSource, string> = { manual: "Nhập tay", voice: "Giọng nói", ocr: "Ảnh hóa đơn", import: "Nhập từ tệp", recurring: "Định kỳ" };

function Line({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4 border-t border-line py-2 text-[15px]"><dt className="shrink-0 text-mut">{label}</dt><dd className="min-w-0 text-right font-medium wrap-anywhere">{value}</dd></div>;
}

export function TransactionDetail({ transaction: t, onDeleted }: { transaction: TransactionDto; onDeleted: () => void }) {
  const today = useToday();
  const [asking, setAsking] = useState(false);
  const remove = useAction(() => api.delete(`/transactions/${t.id}`), { done: "Đã xóa giao dịch", onDone: onDeleted });
  return (
    <div>
      <div className="flex items-center gap-3.5">
        <TransactionTile transaction={t} />
        <div className="min-w-0"><b className="block wrap-anywhere">{transactionTitle(t)}</b><small className="text-[13.5px] text-mut">{formatDayTitle(t.date, today)}</small></div>
      </div>
      <p className="tabular mt-4 mb-2.5 text-[34px] font-semibold tracking-tight">{signedAmount(t)}</p>
      <dl>
        <Line label="Loại" value={TYPES[t.type]} />
        {t.category && <Line label="Danh mục" value={categoryLabel(t.category)} />}
        <Line label="Ví" value={t.toWallet ? `${t.wallet.name} sang ${t.toWallet.name}` : t.wallet.name} />
        {t.goal && <Line label="Mục tiêu" value={`${t.goal.kind ? `${GOAL_KIND_TEXT[t.goal.kind]} · ` : ""}${t.goal.name}`} />}
        <Line label="Ngày" value={formatDate(t.date)} />
        <Line label="Cách nhập" value={SOURCES[t.source]} />
      </dl>
      {t.attachmentUrl && (
        <a href={t.attachmentUrl} target="_blank" rel="noreferrer" className="mt-3 block overflow-hidden rounded-2xl ring-1 ring-line hover:ring-primary">
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh trên Cloudinary, đã nhỏ sẵn */}
          <img src={t.attachmentUrl} alt="Ảnh hóa đơn" loading="lazy" className="max-h-56 w-full bg-soft object-contain" />
          <span className="block px-3 py-2 text-[14px] font-medium text-primary">Xem ảnh hóa đơn cỡ lớn</span>
        </a>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {asking ? (
          <>
            <p className="w-full text-[15px]">Xóa giao dịch này? Số dư ví sẽ tính lại và không khôi phục được.</p>
            <Button variant="danger" disabled={remove.pending} onClick={() => remove.run()}>Xóa hẳn</Button>
            <Button variant="ghost" onClick={() => setAsking(false)}>Giữ lại</Button>
          </>
        ) : (
          <>
            <ButtonLink variant="ghost" href={`/giao-dich/${t.id}/sua`}><Pencil aria-hidden />Sửa</ButtonLink>
            <Button variant="dangerGhost" onClick={() => setAsking(true)}><Trash2 aria-hidden />Xóa</Button>
          </>
        )}
      </div>
    </div>
  );
}
