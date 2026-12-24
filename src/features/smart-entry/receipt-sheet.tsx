"use client";
import { useMutation } from "@tanstack/react-query";
import { Camera, ImageUp, ScanLine, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { useToday } from "@/components/user-provider";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import type { ReceiptResult, SmartDraft } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { useCategories } from "../settings/use-categories";
import { useWallets } from "../wallets/use-wallets";
import { DraftCard } from "./draft-card";
import { draftProblem, fallbackCategory, saveDrafts } from "./drafts";
import { shrinkImage } from "./image";
import { useSmartStatus } from "./use-smart-status";

type Props = { file: File; onClose: () => void; onRetake: () => void; onPickOther: () => void };

/** Ảnh hóa đơn với vạch quét chạy lên xuống trong lúc AI đọc. */
function Preview({ url, scanning }: { url: string; scanning: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[360px] overflow-hidden rounded-[22px] bg-ink/90 p-2.5 shadow-[0_18px_40px_-24px_#0f172a]">
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tạm trên máy, không qua tối ưu ảnh của Next */}
      <img src={url} alt="Ảnh hóa đơn vừa chụp" className={scanning ? "max-h-[46dvh] w-full rounded-2xl object-contain opacity-80" : "max-h-48 w-full rounded-2xl object-contain"} />
      {scanning && (
        <span aria-hidden className="absolute inset-x-3 h-14 animate-scan bg-linear-to-b from-transparent via-glow/60 to-transparent">
          <i className="absolute inset-x-0 top-1/2 h-0.5 bg-glow shadow-[0_0_16px_4px_var(--glow)]" />
        </span>
      )}
    </div>
  );
}

/**
 * Đọc hóa đơn: thu nhỏ ảnh, gửi AI đọc, hiện bản nháp khoản chi kèm chỗ cần kiểm lại.
 * AI không đọc được thì vẫn giữ ảnh và để người dùng tự gõ số tiền. Lưu kèm ảnh (mặc định) thì ảnh được tải lên
 * Cloudinary của kho người dùng và hiện trong Lưu trữ cùng ảnh chụp món, ghi là Hóa đơn.
 */
export function ReceiptSheet({ file, onClose, onRetake, onPickOther }: Props) {
  const today = useToday();
  const status = useSmartStatus();
  const wallets = useWallets();
  const categories = useCategories();
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [draft, setDraft] = useState<SmartDraft | null>(null);
  const [keep, setKeep] = useState(true);
  const [checked, setChecked] = useState(false);
  const sent = useRef<File | null>(null);

  const read = useMutation({
    mutationFn: (blob: Blob) => {
      const form = new FormData();
      form.set("image", blob, "hoa-don.jpg");
      return api.upload<ReceiptResult>("/smart/receipt", form);
    },
    onSuccess: (result) => setDraft(result.draft),
  });

  useEffect(() => {
    if (sent.current === file) return;
    sent.current = file;
    let url = "";
    void shrinkImage(file).then((blob) => {
      url = URL.createObjectURL(blob);
      setImage({ blob, url });
      read.mutate(blob);
    });
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const canKeep = status.data?.images === true;
  const active = wallets.data?.filter((w) => !w.isArchived) ?? [];
  // AI không đọc được (lỗi, hay chưa có khóa): vẫn giữ ảnh, người dùng tự gõ số tiền rồi lưu, ảnh vẫn vào Lưu trữ.
  const failed = status.data?.ai === false || read.isError;
  const blank: SmartDraft | null = categories.data && wallets.data
    ? { type: "expense", amount: 0, note: "", date: today, categoryId: fallbackCategory(categories.data, "expense"), walletId: active[0]?.id ?? null, icon: null }
    : null;
  const current = draft ?? (failed ? blank : null);
  const keeping = Boolean(image) && keep && canKeep;
  const save = useAction(() => saveDrafts("ocr", [current!], image ? { blob: image.blob, keep: keeping } : undefined), {
    done: keeping ? "Đã lưu khoản chi, ảnh hóa đơn nằm trong Lưu trữ" : "Đã lưu khoản chi từ hóa đơn",
    onDone: onClose,
  });
  const trySave = () => {
    setChecked(true);
    if (current && !draftProblem(current)) save.run();
  };

  const result = read.data;
  const retake = (
    <div className="flex flex-wrap justify-center gap-2.5">
      <Button size="sm" variant="ghost" onClick={onRetake}><Camera aria-hidden />Chụp lại</Button>
      <Button size="sm" variant="ghost" onClick={onPickOther}><ImageUp aria-hidden />Chọn ảnh khác</Button>
    </div>
  );
  const card = current && wallets.data && categories.data && (
    <DraftCard draft={current} index={0} wallets={active} categories={categories.data} today={today}
      showErrors={checked} noteLabel="Nơi mua" onChange={(patch) => setDraft({ ...current, ...patch })} />
  );
  const keepBox = canKeep ? (
    <label className="flex items-center gap-3 font-medium">
      <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="size-5 accent-primary" />Lưu ảnh hóa đơn vào Lưu trữ
    </label>
  ) : (
    <p className="text-[14.5px] text-mut">Chưa lưu ảnh được vì chưa có Cloudinary. Giao dịch vẫn lưu bình thường.</p>
  );
  let body;
  if (failed) {
    const why = read.error?.message ?? status.data?.aiMessage ?? "AI chưa đọc được hóa đơn";
    body = (
      <div className="grid gap-4 pt-1">
        {image && <Preview url={image.url} scanning={false} />}
        {retake}
        <p className="flex gap-2.5 rounded-2xl bg-warn-bg px-4 py-3 text-[15px] text-warn">
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>{why.replace(/\.?$/, ".")} Bạn tự nhập số tiền bên dưới{canKeep ? ", ảnh hóa đơn vẫn được lưu vào Lưu trữ" : ""}.</span>
        </p>
        {card}
        {keepBox}
      </div>
    );
  } else if (!result || !draft) {
    body = (
      <div className="grid gap-4 py-2" role="status">
        {image ? <Preview url={image.url} scanning /> : <span className="mx-auto h-72 w-full max-w-[360px] animate-pulse rounded-[22px] bg-soft" />}
        <p className="flex items-center justify-center gap-2 font-semibold text-strong"><ScanLine aria-hidden className="size-5 animate-pulse" />AI đang đọc hóa đơn…</p>
      </div>
    );
  } else {
    body = (
      <div className="grid gap-4 pt-1">
        {image && <Preview url={image.url} scanning={false} />}
        {retake}
        <h3 className="font-semibold">Kiểm tra trước khi lưu{result.merchant && <span className="font-normal text-mut"> · {result.merchant}</span>}</h3>
        {result.warnings.map((w) => (
          <p key={w} className="flex animate-pop gap-2.5 rounded-2xl bg-warn-bg px-4 py-3 text-[15px] text-warn"><TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />{w}</p>
        ))}
        {card}
        {result.items.length > 0 && (
          <details className="group rounded-2xl bg-soft px-4 py-3">
            <summary className="font-semibold">{result.items.length} mặt hàng đọc được</summary>
            <ul className="mt-2 divide-y divide-line text-[15px]">
              {result.items.map((item, i) => (
                <li key={i} className="flex justify-between gap-3 py-1.5"><span className="min-w-0 wrap-anywhere">{item.name}</span><span className="tabular shrink-0">{item.amount === null ? "?" : formatMoney(item.amount)}</span></li>
              ))}
            </ul>
          </details>
        )}
        {keepBox}
      </div>
    );
  }

  const footer = current && (result || failed) ? (
    <Button className="w-full" onClick={trySave} disabled={save.pending || !wallets.data}>
      {save.pending ? "Đang lưu…" : current.amount ? `Lưu khoản ${current.type === "income" ? "thu" : "chi"} ${formatMoney(current.amount)}` : "Lưu khoản chi"}
    </Button>
  ) : undefined;

  return <ActionSheet title="Đọc hóa đơn" onClose={onClose} footer={footer}>{body}</ActionSheet>;
}
