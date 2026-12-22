import Image from "next/image";
import { cn } from "@/lib/cn";
import { DongCoin } from "./dong-coin";

/** Hình dán 3D (Fluent Emoji) trong public/stickers. Chỉ để trang trí nên không có chữ thay thế. Riêng "coin" là đồng xu chữ đ tự vẽ. */
export function Sticker({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  if (name === "coin") return <DongCoin size={size} className={className} />;
  return <Image src={`/stickers/${name}.webp`} alt="" width={size} height={size} unoptimized draggable={false} className={cn("pointer-events-none shrink-0 select-none", className)} />;
}
