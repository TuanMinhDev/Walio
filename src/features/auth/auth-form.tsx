"use client";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props = { title: string; action: string; busy: boolean; error?: string; onSubmit: (form: FormData) => void; children: ReactNode; footer: ReactNode };

export function AuthForm({ title, action, busy, error, onSubmit, children, footer }: Props) {
  return (
    <form
      noValidate
      className="grid gap-4 lg:gap-[18px]"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget));
      }}
    >
      <h1>{title}</h1>
      {children}
      {error && <p role="alert" className="rounded-xl bg-danger-bg px-4 py-3 text-[15px] text-danger">{error}</p>}
      <Button type="submit" disabled={busy}>{busy ? "Đang xử lý…" : action}</Button>
      <p className="text-[14.5px] text-mut">{footer}</p>
    </form>
  );
}
