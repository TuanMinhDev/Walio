"use client";
import { TriangleAlert } from "lucide-react";
import { useState, type ReactNode } from "react";
import { formatMoney } from "@/lib/money";
import { shortfallText, type Shortfall } from "@/lib/shortfall";
import { Sticker } from "./sticker";
import { Button } from "./ui/button";
import { Dialog } from "./ui/dialog";

/** Dòng báo vàng dưới ô ví: ví không đủ tiền cho khoản đang nhập. */
export function ShortfallNote({ shortfall }: { shortfall: Shortfall }) {
  return (
    <p className="flex gap-2 rounded-xl bg-warn-bg px-3 py-2.5 text-[14px] leading-snug text-warn">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />{shortfallText(shortfall)}
    </p>
  );
}

/** Hộp hỏi lại: có sticker, tiêu đề, lời giải thích và hai nút. Nút chính đứng trước. */
export function ConfirmDialog({ title, children, confirm, cancel, danger, onConfirm, onClose }: {
  title: string; children: ReactNode; confirm: string; cancel: string; danger?: boolean; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="-mt-2 grid justify-items-center gap-3 text-center">
        <Sticker name="ui-warning" size={52} />
        {children}
        <div className="mt-1 grid w-full grid-cols-2 gap-2.5">
          {danger ? (
            <>
              <Button variant="danger" onClick={onConfirm}>{confirm}</Button>
              <Button variant="ghost" onClick={onClose}>{cancel}</Button>
            </>
          ) : (
            <>
              <Button onClick={onClose}>{cancel}</Button>
              <Button variant="ghost" onClick={onConfirm}>{confirm}</Button>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}

/**
 * Chặn lần bấm lưu khi có ví không đủ tiền: hỏi lại một lần, "Đổi ví" để quay lại sửa, "Vẫn lưu" thì lưu tiếp.
 * Không chặn hẳn, vì có lúc số dư trong app chưa khớp với ví thật.
 */
export function useShortfallGuard({ confirm: confirmLabel = "Vẫn lưu", verb = "Lưu" }: { confirm?: string; verb?: string } = {}) {
  const [asking, setAsking] = useState<{ shortfalls: Shortfall[]; proceed: () => void } | null>(null);
  const guard = (shortfalls: Shortfall[], proceed: () => void) => (shortfalls.length ? setAsking({ shortfalls, proceed }) : proceed());
  const one = asking?.shortfalls.length === 1 ? asking.shortfalls[0] : null;
  const dialog = asking && (
    <ConfirmDialog title={one ? `Ví ${one.name} không đủ tiền` : `${asking.shortfalls.length} ví không đủ tiền`} confirm={confirmLabel} cancel="Đổi ví"
      onClose={() => setAsking(null)} onConfirm={() => { const { proceed } = asking; setAsking(null); proceed(); }}>
      <div className="grid gap-1.5 text-[15px] leading-relaxed">
        {asking.shortfalls.map((s) => (
          <p key={s.walletId}>
            {s.name} đang {s.balance >= 0 ? <>còn <b>{formatMoney(s.balance)}</b></> : <>âm <b>{formatMoney(-s.balance)}</b></>}. {verb} {formatMoney(s.need)} thì ví sẽ <b className="text-danger">âm {formatMoney(-s.after)}</b>.
          </p>
        ))}
      </div>
      <p className="text-[14px] text-mut">Có thể bạn trả bằng ví khác, hoặc số dư trong app chưa đúng với ví thật.</p>
    </ConfirmDialog>
  );
  return { guard, dialog };
}
