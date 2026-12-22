import type { ReactNode } from "react";
import { Button } from "./button";

export function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 px-4 py-10 text-center">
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
    <div role="status" aria-label="Đang tải" className="grid animate-pulse gap-4">
      {Array.from({ length: rows }, (_, i) => <span key={i} className="h-12 rounded-xl bg-soft" />)}
    </div>
  );
}
