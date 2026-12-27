import { useId } from "react";

/** Nhân vật trợ lý: đầu robot xanh, kính tối, mắt sáng. Tự vẽ để hợp với màu của ứng dụng, chỉ để trang trí. wave: giơ tay phải vẫy chào. sad: miệng mếu (hết lượt AI). */
export function Mascot({ size = 40, className, wave, sad }: { size?: number; className?: string; wave?: boolean; sad?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5b86ff" /><stop offset="1" stopColor="#1637a8" /></linearGradient>
      </defs>
      <line x1="24" y1="5" x2="24" y2="11" stroke="#1637a8" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="24" cy="4.5" r="3" fill="#f4b93f" />
      <rect x="2.5" y="21" width="5" height="9" rx="2.5" fill="#1637a8" />
      {wave ? (
        <rect x="40.5" y="12" width="5" height="12" rx="2.5" fill="#1637a8" className="animate-wave-arm" style={{ transformBox: "view-box", transformOrigin: "43px 24px" }} />
      ) : (
        <rect x="40.5" y="21" width="5" height="9" rx="2.5" fill="#1637a8" />
      )}
      <rect x="6" y="10" width="36" height="31" rx="12" fill={`url(#${id})`} />
      <rect x="11" y="16" width="26" height="15" rx="7.5" fill="#0d1f5c" />
      <circle cx="19" cy="23.5" r="3.2" fill="#8fe3ff" />
      <circle cx="29" cy="23.5" r="3.2" fill="#8fe3ff" />
      <path d={sad ? "M19.5 37q4.5 -3 9 0" : "M19.5 35q4.5 3 9 0"} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
