"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean };

/**
 * Tấm trượt từ dưới lên trên điện thoại, hộp giữa màn trên máy tính. Dùng thẻ <dialog> nên có sẵn
 * khóa nền, bẫy focus và phím Esc. footer luôn nằm dưới đáy, phần giữa cuộn được.
 */
export function ActionSheet({ title, onClose, children, footer, wide }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // Đưa focus vào tiêu đề thay vì nút đóng: không hiện viền focus thừa, trình đọc màn hình đọc tên tấm.
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      // React cho sự kiện close của hộp con nổi lên hộp cha: chỉ đóng khi chính hộp này đóng.
      onClose={(e) => e.target === e.currentTarget && onClose()}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className={cn(
        "m-0 mt-auto max-h-[92dvh] w-full max-w-none animate-rise overflow-hidden rounded-t-[28px] bg-white text-ink shadow-2xl",
        "sm:m-auto sm:max-h-[calc(100dvh-48px)] sm:animate-pop sm:rounded-[28px]",
        wide ? "sm:w-[min(640px,calc(100vw-48px))]" : "sm:w-[min(520px,calc(100vw-48px))]",
      )}
    >
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-2 sm:px-6 sm:pt-5">
          <span aria-hidden className="absolute top-2 left-1/2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-line sm:hidden" />
          <h2 ref={heading} tabIndex={-1} className="pt-2 outline-none sm:pt-0">{title}</h2>
          <button type="button" aria-label="Đóng" onClick={() => ref.current?.close()} className="-mr-2 grid size-11 shrink-0 place-items-center rounded-xl text-mut hover:bg-soft">
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-6">{children}</div>
        {footer && <div className="border-t border-line bg-white px-5 pt-3 pb-[calc(14px+env(safe-area-inset-bottom))] sm:px-6 sm:pb-5">{footer}</div>}
      </div>
    </dialog>
  );
}
