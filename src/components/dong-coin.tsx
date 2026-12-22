import { useId } from "react";
import { cn } from "@/lib/cn";

/** Đồng xu vàng có chữ đ ở giữa: biểu tượng tiền của ứng dụng. Chỉ để trang trí. */
export function DongCoin({ size = 28, className }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden viewBox="0 0 64 64" width={size} height={size} className={cn("pointer-events-none shrink-0 select-none", className)}>
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe27a" />
          <stop offset="0.55" stopColor="#f7b500" />
          <stop offset="1" stopColor="#d98a00" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd24a" />
          <stop offset="1" stopColor="#f2a100" />
        </linearGradient>
      </defs>
      {/* Mép dày phía dưới cho đồng xu có khối. */}
      <circle cx="32" cy="35" r="27" fill="#b96f00" />
      <circle cx="32" cy="31" r="27" fill={`url(#${id}a)`} />
      <circle cx="32" cy="31" r="20.5" fill={`url(#${id}b)`} stroke="#c98200" strokeWidth="1.6" />
      <path d="M14 22a21 21 0 0 1 22-11" fill="none" stroke="#fff6c9" strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
      <text x="32" y="41" textAnchor="middle" fontSize="29" fontWeight="800" fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" fill="#8a5200">đ</text>
      <text x="32" y="40" textAnchor="middle" fontSize="29" fontWeight="800" fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" fill="#fff8dc">đ</text>
    </svg>
  );
}
