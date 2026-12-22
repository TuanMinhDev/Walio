import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./button";

export function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 px-4 py-10 text-center">
      <span aria-hidden className="animate-pop mb-1 grid size-16 place-items-center rounded-[22px] bg-[linear-gradient(135deg,var(--tint),color-mix(in_srgb,var(--glow)_40%,white))] text-primary">
        <Sparkles className="size-7" />
      </span>
      <h2>{title}</h2>
      {text && <p className="max-w-[34em] text-mut">{text}</p>}
      {children}
    </div>
  );
}

export function LoadError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return <Empty title="Chưa tải được dữ liệu" text={error.message}><Button variant="ghost" onClick={onRetry}>Thử lại</Button></Empty>;
}

export function Loading({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Đang tải" className="grid gap-4">
      {Array.from({ length: rows }, (_, i) => <span key={i} className="skeleton h-12 rounded-2xl" style={{ animationDelay: `${i * 90}ms` }} />)}
    </div>
  );
}
