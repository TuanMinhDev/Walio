"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

/** Hộp thoại dùng thẻ <dialog>: có sẵn khóa nền, bẫy focus và phím Esc. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      // React cho sự kiện close của hộp con nổi lên hộp cha: chỉ đóng khi chính hộp này đóng.
      onClose={(e) => e.target === e.currentTarget && onClose()}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto max-h-[calc(100dvh-32px)] w-[min(460px,calc(100vw-32px))] rounded-[22px] bg-white text-ink"
    >
      <div className="grid gap-5 p-6">
        <div className="flex items-center justify-between gap-3">
          <h2>{title}</h2>
          <button type="button" aria-label="Đóng" onClick={() => ref.current?.close()} className="-m-2.5 grid size-11 place-items-center rounded-xl text-mut hover:bg-soft">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
