import Image from "next/image";
import { cn } from "@/lib/cn";

/** Hình dán màu (Fluent Emoji) trong public/stickers. Chỉ để trang trí nên không có chữ thay thế. */
export function Sticker({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  return <Image src={`/stickers/${name}.svg`} alt="" width={size} height={size} unoptimized draggable={false} className={cn("pointer-events-none shrink-0 select-none", className)} />;
}
