"use client";
import { cn } from "@/lib/cn";

type Props = { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean; className?: string };

/** Công tắc bật, tắt. Bật thì nền màu chính, viên trắng trượt sang phải. */
export function Switch({ checked, onChange, label, disabled, className }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full p-1 transition-[background-color,filter] duration-200 hover:brightness-105 disabled:opacity-60",
        checked ? "accent-bg" : "bg-track",
        className,
      )}
    >
      <span aria-hidden className={cn("size-6 rounded-full bg-white shadow-[0_2px_6px_-1px_#0f172a40] transition-transform duration-200", checked && "translate-x-5")} />
    </button>
  );
}
