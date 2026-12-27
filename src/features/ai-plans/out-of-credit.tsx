"use client";
import { Hourglass, Keyboard, Sparkles } from "lucide-react";
import { useEffect } from "react";
import { Mascot } from "@/components/mascot";
import { Button, ButtonLink } from "@/components/ui/button";
import { AI_PLAN_PATH, shortDate } from "@/lib/ai-plans";
import { useSmartStatus } from "../smart-entry/use-smart-status";

/** Số lượt vừa tải trong chừng này thì không tải lại. */
const FRESH_MS = 5000;

/**
 * Thẻ Hết lượt AI, thay cho micro, ảnh hóa đơn hay ô hỏi Trợ lý. Mở ra thì tải lại số lượt, vì lượt cuối có thể vừa dùng ở chỗ khác.
 * manual: có nút Nhập tay (Nói, Chụp hóa đơn); Trợ lý không có. onManual: tự nhập ngay tại chỗ (hóa đơn đã chụp thì giữ ảnh), không mở màn Thêm giao dịch.
 */
export function OutOfCredit({ onClose, manual = true, onManual }: { onClose?: () => void; manual?: boolean; onManual?: () => void }) {
  const status = useSmartStatus();
  const { refetch, dataUpdatedAt } = status;
  useEffect(() => {
    if (Date.now() - dataUpdatedAt > FRESH_MS) void refetch();
    // Chỉ kiểm lúc mở thẻ.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refetch]);
  const credit = status.data?.credit;
  const text = !credit
    ? "Bạn đã dùng hết lượt AI của tháng này."
    : credit.freeQuota > 0
      ? `Bạn đã dùng hết ${credit.freeQuota} lượt miễn phí của tháng ${Number(credit.month.slice(5))}. Lượt mới có vào ngày ${shortDate(credit.resetOn)}.`
      : "Tài khoản của bạn không có lượt miễn phí hằng tháng. Mua một gói để dùng Nói, Chụp hóa đơn và Trợ lý.";
  return (
    <div className="grid justify-items-center gap-3 py-3 text-center">
      <Mascot size={88} sad className="animate-pop" />
      <h3 className="text-[19px] font-semibold">Hết lượt AI tháng này</h3>
      <p className="max-w-[30em] text-mut">{text}</p>
      {credit?.pending && (
        <p className="flex items-start gap-2 rounded-2xl bg-warn-bg px-3.5 py-2.5 text-left text-[14.5px] text-warn">
          <Hourglass aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{credit.pending.name} ({credit.pending.credits} lượt) đang chờ admin xác nhận.</span>
        </p>
      )}
      <div className="mt-1 grid w-full max-w-[360px] gap-2.5">
        <ButtonLink href={AI_PLAN_PATH} onClick={onClose}><Sparkles aria-hidden />Xem gói AI</ButtonLink>
        {onManual ? <Button variant="ghost" onClick={onManual}><Keyboard aria-hidden />Tự nhập số tiền, vẫn giữ ảnh</Button>
          : manual && <ButtonLink href="/giao-dich/them" variant="ghost" onClick={onClose}><Keyboard aria-hidden />Nhập tay, không tốn lượt</ButtonLink>}
      </div>
    </div>
  );
}
