"use client";
import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/cn";

type Props<T extends string> = { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void; className?: string };

/** Nhóm nút chọn một. Viên trắng trượt sang nút được chọn. */
export function Segmented<T extends string>({ label, value, options, onChange, className }: Props<T>) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className={cn("flex gap-0.5 rounded-2xl bg-soft p-1 ring-1 ring-line/60", className)}>
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className="relative min-h-10 flex-1 rounded-xl px-2 text-[14.5px] font-medium whitespace-nowrap text-mut transition-colors hover:text-ink aria-pressed:font-semibold aria-pressed:text-strong sm:px-4 sm:text-[15px]"
        >
          {key === value && <motion.span layoutId={id} transition={{ type: "spring", stiffness: 480, damping: 38 }} className="absolute inset-0 rounded-xl bg-white shadow-[0_2px_8px_-2px_#0f172a2e]" />}
          <span className="relative">{text}</span>
        </button>
      ))}
    </div>
  );
}
