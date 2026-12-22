import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const VARIANTS = {
  primary: "bg-primary text-white hover:bg-strong disabled:bg-line disabled:text-mut",
  ghost: "bg-white text-ink inset-ring-[1.5px] inset-ring-field hover:bg-soft disabled:text-mut",
  light: "bg-white text-strong inset-ring-[1.5px] inset-ring-track hover:bg-tint",
  danger: "bg-danger text-white hover:brightness-110",
  dangerGhost: "bg-white text-danger inset-ring-[1.5px] inset-ring-field hover:bg-danger-bg",
};
const SIZES = { md: "min-h-12 px-5 py-2.5", sm: "min-h-10 px-3.5 py-1.5 text-[14.5px]" };
const BASE = "inline-flex items-center justify-center gap-2 rounded-xl text-center font-semibold transition-colors [&_svg]:size-5 [&_svg]:shrink-0";

type Look = { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES };
const look = ({ variant = "primary", size = "md" }: Look, className?: string) => cn(BASE, VARIANTS[variant], SIZES[size], className);

export function Button({ variant, size, className, type = "button", ...props }: ComponentProps<"button"> & Look) {
  return <button type={type} className={look({ variant, size }, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Look) {
  return <Link className={look({ variant, size }, className)} {...props} />;
}

const TEXT = "inline-flex min-h-9 items-center gap-1.5 text-[15px] font-semibold whitespace-nowrap text-primary hover:underline [&_svg]:size-[17px]";
export function TextButton({ className, type = "button", ...props }: ComponentProps<"button">) {
  return <button type={type} className={cn(TEXT, className)} {...props} />;
}
export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link className={cn(TEXT, className)} {...props} />;
}
