import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const TONES = { danger: "bg-danger-bg text-danger", warn: "bg-warn-bg text-warn", good: "bg-good-bg text-good", tint: "bg-tint text-strong", mut: "bg-soft text-mut" };

export function Tag({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13.5px] leading-tight font-semibold whitespace-nowrap [&_svg]:size-[15px]", TONES[tone])}>{children}</span>;
}

export function Tile({ tone = "tint", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <span className={cn("grid size-[42px] shrink-0 place-items-center rounded-[14px] [&_svg]:size-5", TONES[tone])}>{children}</span>;
}
