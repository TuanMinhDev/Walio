"use client";
import { motion } from "motion/react";
import { Camera, ImageUp, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PhotoSourceSheet } from "@/components/photo-source-sheet";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { useToday } from "@/components/user-provider";
import { formatMoney } from "@/lib/money";
import type { CategoryDto, SmartDraft, WalletDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { useCategories } from "../settings/use-categories";
import { DraftCard } from "../smart-entry/draft-card";
import { draftProblem, fallbackCategory } from "../smart-entry/drafts";
import { shrinkImage } from "../smart-entry/image";
import { useSmartStatus } from "../smart-entry/use-smart-status";
import { useWallets } from "../wallets/use-wallets";
import { saveMoment } from "./use-photos";

type Props = { file: File; onClose: () => void; onRetake: () => void; onPickOther: () => void };

/** Chụp món thường là đồ ăn uống, trả bằng tiền mặt: điền sẵn, người dùng đổi được. */
function firstDraft(today: string, categories: CategoryDto[], wallets: WalletDto[]): SmartDraft {
  const food = categories.find((c) => c.type === "expense" && c.parentId === null && c.name === "Ăn uống")?.id;
  const wallet = wallets.find((w) => w.type === "cash") ?? wallets[0];
  return { type: "expense", amount: 0, note: "", date: today, categoryId: food ?? fallbackCategory(categories, "expense"), walletId: wallet?.id ?? null, icon: null };
}

/** Ảnh vuông bo tròn, chữ ghi chú nổi trên ảnh như một tấm thiệp nhỏ. */
function Polaroid({ url, note }: { url: string; note: string }) {
  return (
    <motion.figure initial={{ opacity: 0, scale: 0.92, rotate: -2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 26 }}
      className="relative mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-[34px] bg-ink shadow-[0_24px_50px_-26px_#0f172a] sm:max-w-[340px]">
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tạm trên máy, chưa có link */}
      <img src={url} alt="Ảnh vừa chụp" className="size-full object-cover" />
      {note.trim() && (
        <figcaption className="absolute inset-x-6 bottom-5 mx-auto w-fit max-w-full truncate rounded-full bg-black/45 px-4 py-1.5 text-center text-[15px] font-semibold text-white backdrop-blur-md">
          {note}
        </figcaption>
      )}
    </motion.figure>
  );
}

/** Chụp món: xem lại ảnh, gõ số tiền, lưu thành một khoản chi kèm ảnh. */
export function MomentSheet({ file, onClose, onRetake, onPickOther }: Props) {
  const today = useToday();
  const status = useSmartStatus();
  const wallets = useWallets();
  const categories = useCategories();
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [edit, setEdit] = useState<SmartDraft | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let url = "";
    let live = true;
    void shrinkImage(file).then((blob) => {
      if (!live) return;
      url = URL.createObjectURL(blob);
      setImage({ blob, url });
    });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  const active = wallets.data?.filter((w) => !w.isArchived) ?? [];
  const draft = edit ?? (categories.data && wallets.data ? firstDraft(today, categories.data, active) : null);
  const save = useAction(() => saveMoment(draft!, image!.blob), { done: "Đã lưu ảnh và khoản chi", onDone: onClose });
  const noCloud = status.data?.images === false;
  const trySave = () => {
    setChecked(true);
    if (draft && image && !draftProblem(draft)) save.run();
  };

  const footer = noCloud ? undefined : (
    <Button className="w-full" onClick={trySave} disabled={save.pending || !image || !draft}>
      {save.pending ? "Đang lưu ảnh…" : draft?.amount ? `Lưu ${draft.type === "income" ? "khoản thu" : "khoản chi"} ${formatMoney(draft.amount)}` : "Lưu ảnh"}
    </Button>
  );

  return (
    <ActionSheet title="Chụp món" onClose={onClose} footer={footer}>
      <div className="grid gap-4 pt-1">
        {image ? <Polaroid url={image.url} note={draft?.note ?? ""} /> : <span className="skeleton mx-auto aspect-square w-full max-w-[300px] rounded-[34px] sm:max-w-[340px]" />}
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button size="sm" variant="ghost" onClick={onRetake}><Camera aria-hidden />Chụp lại</Button>
          <Button size="sm" variant="ghost" onClick={onPickOther}><ImageUp aria-hidden />Chọn ảnh khác</Button>
        </div>
        {noCloud && (
          <p className="flex gap-2.5 rounded-2xl bg-warn-bg px-4 py-3 text-[15px] text-warn">
            <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />Chưa lưu ảnh được vì admin chưa nhập Cloudinary.
          </p>
        )}
        {draft && !noCloud && (
          <DraftCard draft={draft} index={0} wallets={active} categories={categories.data ?? []} today={today} showErrors={checked} noteLabel="Món gì"
            onChange={(patch) => setEdit({ ...draft, ...patch })} />
        )}
      </div>
    </ActionSheet>
  );
}

type Open = { file: File; n: number } | null;

/**
 * Nút chụp món dùng ở bất cứ đâu: choose() hỏi chụp mới hay chọn ảnh có sẵn, open() mở thẳng máy ảnh, pick() mở thẳng thư viện ảnh.
 * Đặt element vào cây giao diện để có ô chọn tệp ẩn, tấm hỏi lấy ảnh từ đâu và tấm Chụp món.
 */
export function useMomentCapture(): { choose: () => void; open: () => void; pick: () => void; element: ReactNode } {
  const [state, setState] = useState<Open>(null);
  const [choosing, setChoosing] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) setState({ file, n: Date.now() });
  };
  const open = () => camera.current?.click();
  const pick = () => gallery.current?.click();
  const choose = () => setChoosing(true);
  const element = (
    <>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={onFile} />
      {choosing && (
        <PhotoSourceSheet title="Chụp món" cameraHint="Mở máy ảnh, chụp món vừa mua hay vừa ăn" galleryHint="Ảnh món đã chụp sẵn trong máy"
          onCamera={() => { setChoosing(false); open(); }} onGallery={() => { setChoosing(false); pick(); }} onClose={() => setChoosing(false)} />
      )}
      {state && <MomentSheet key={state.n} file={state.file} onClose={() => setState(null)} onRetake={open} onPickOther={pick} />}
    </>
  );
  return { choose, open, pick, element };
}
