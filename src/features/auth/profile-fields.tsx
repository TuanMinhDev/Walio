"use client";
import { ChevronDown, ImagePlus } from "lucide-react";
import { useRef, useState } from "react";
import { Avatar } from "@/components/user-avatar";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/cn";
import { AVATARS, avatarSet, type AvatarId } from "@/lib/profile";
import type { Gender } from "@/lib/types";

const SIDE = 256;
const QUALITY = 0.85;

/** Cắt ảnh thành hình vuông ở giữa, thu còn 256 px, JPEG. Ảnh điện thoại vài MB còn khoảng 20 KB. */
export async function toAvatarDataUrl(file: File) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", QUALITY);
}

export function GenderPicker({ value, onChange, error }: { value: Gender | ""; onChange: (gender: Gender) => void; error?: string }) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-[14.5px] font-medium text-mut">Giới tính</p>
      <Segmented<Gender | ""> label="Giới tính" value={value} onChange={(g) => g && onChange(g)} options={[["male", "Nam"], ["female", "Nữ"]]} className={cn("min-h-12", error && "ring-danger")} />
      {error && <p role="alert" className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  );
}

/** Ảnh đã chọn: hình có sẵn, ảnh tự tải (data URL hoặc địa chỉ), hoặc null là để app tự chọn theo tuổi và giới tính. */
export type AvatarChoice = { preset: AvatarId } | { image: string } | null;

type PickerProps = { name: string; birthday: string | null; gender: Gender | null; today: string; value: AvatarChoice; onChange: (choice: AvatarChoice) => void; current?: string | null; busy?: boolean };

/**
 * Chọn ảnh đại diện: bộ hình hợp tuổi và giới tính, kèm nút tải ảnh của mình. Ô to bên trái là ảnh đang dùng.
 * "Xem thêm" mở các hình còn lại (nhóm tuổi và giới tính khác); đang dùng hình ngoài bộ thì mở sẵn để thấy hình đang chọn.
 * current: ảnh tự tải đã lưu (ở màn Cài đặt), để vẫn hiện khi chưa chọn gì mới.
 */
export function AvatarPicker({ name, birthday, gender, today, value, onChange, current, busy }: PickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const set = avatarSet(birthday, gender, today);
  const rest = AVATARS.filter((id) => !set.includes(id));
  const chosen = value && "preset" in value ? value.preset : null;
  const [more, setMore] = useState(() => chosen !== null && !set.includes(chosen));
  const preview = value ? ("preset" in value ? `/avatars/${value.preset}.webp` : value.image) : (current ?? `/avatars/${set[0]}.webp`);
  const tile = (id: AvatarId) => (
    <button key={id} type="button" disabled={busy} aria-label="Chọn hình này" aria-pressed={chosen === id} onClick={() => onChange({ preset: id })}
      className="size-12 shrink-0 overflow-hidden rounded-full bg-soft ring-2 ring-transparent transition hover:scale-105 aria-pressed:ring-primary disabled:opacity-60">
      {/* eslint-disable-next-line @next/next/no-img-element -- hình nhỏ có sẵn */}
      <img src={`/avatars/${id}.webp`} alt="" loading="lazy" className="size-full object-cover" />
    </button>
  );
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      onChange({ image: await toAvatarDataUrl(file) });
    } catch {
      setError("Không đọc được ảnh này, bạn chọn ảnh khác nhé");
    }
  };
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-[14.5px] font-medium text-mut">Ảnh đại diện</p>
      <div className="flex items-start gap-3.5">
        <Avatar src={preview} name={name || "?"} className="size-[72px] text-[28px] ring-4 ring-tint" />
        <div className="flex min-w-0 flex-1 flex-wrap gap-2 py-1 pl-0.5">
          {set.map(tile)}
          <button type="button" disabled={busy} onClick={() => input.current?.click()} aria-label="Tải ảnh của bạn"
            className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-dashed border-primary/40 bg-tint text-primary transition hover:scale-105 disabled:opacity-60">
            <ImagePlus aria-hidden className="size-5" />
          </button>
        </div>
      </div>
      <button type="button" aria-expanded={more} onClick={() => setMore(!more)}
        className="mt-2 inline-flex items-center gap-1 text-[14.5px] font-semibold text-primary hover:underline">
        {more ? "Thu gọn" : `Xem thêm ${rest.length} hình`}
        <ChevronDown aria-hidden className={cn("size-4 transition", more && "rotate-180")} />
      </button>
      {more && <div className="mt-2 flex flex-wrap gap-2 rounded-2xl border border-line p-3">{rest.map(tile)}</div>}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
      <p className={cn("mt-1.5 text-sm", error ? "text-danger" : "text-mut")} role={error ? "alert" : undefined}>
        {error ?? (gender || birthday ? "Bộ hình hợp với tuổi và giới tính của bạn, hoặc tải ảnh của bạn lên." : "Chọn giới tính và ngày sinh để có bộ hình hợp với bạn.")}
      </p>
    </div>
  );
}
