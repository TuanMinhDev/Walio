"use client";
import { Camera, ImageUp } from "lucide-react";
import { ActionSheet } from "./ui/action-sheet";

const CHOICE = "flex w-full items-center gap-3.5 rounded-2xl bg-soft px-4 py-3.5 text-left transition hover:bg-tint";
const ICON = "grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-white";

type Props = { title: string; cameraHint: string; galleryHint: string; onCamera: () => void; onGallery: () => void; onClose: () => void };

/**
 * Hỏi lấy ảnh từ đâu: chụp mới bằng máy ảnh, hay chọn ảnh có sẵn trong thư viện.
 * onCamera và onGallery phải bấm ô chọn tệp ngay trong lượt bấm, trình duyệt mới cho mở máy ảnh hay thư viện.
 */
export function PhotoSourceSheet({ title, cameraHint, galleryHint, onCamera, onGallery, onClose }: Props) {
  return (
    <ActionSheet title={title} onClose={onClose}>
      <div className="grid gap-2.5">
        <button type="button" onClick={onCamera} className={CHOICE}>
          <span aria-hidden className={ICON}><Camera className="size-5" /></span>
          <span className="min-w-0"><b className="block text-[16px] text-ink">Chụp ảnh</b><small className="block text-[14px] text-mut">{cameraHint}</small></span>
        </button>
        <button type="button" onClick={onGallery} className={CHOICE}>
          <span aria-hidden className={ICON}><ImageUp className="size-5" /></span>
          <span className="min-w-0"><b className="block text-[16px] text-ink">Chọn từ thư viện ảnh</b><small className="block text-[14px] text-mut">{galleryHint}</small></span>
        </button>
      </div>
    </ActionSheet>
  );
}
