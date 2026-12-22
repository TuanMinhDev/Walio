import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Rosette } from "./rosette";

type Props = { title: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode };

/** Khung một màn: dải tiêu đề có hoa văn và tờ nội dung màu trắng. */
export function Page({ title, subtitle, actions, children }: Props) {
  return (
    <div className="flex flex-1 flex-col bg-top">
      <header className="page-x relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5 overflow-hidden py-5 lg:min-h-32 lg:py-8">
        <Rosette className="-top-[110px] -right-[90px] size-[300px] text-rosette opacity-30 lg:-top-[150px] lg:-right-[60px] lg:size-[420px]" />
        <div className="relative min-w-0">
          <h1>{title}</h1>
          {subtitle && <p className="mt-1.5 text-top-mut">{subtitle}</p>}
        </div>
        {actions && <div className="relative flex flex-wrap items-center gap-2.5">{actions}</div>}
      </header>
      <Sheet>{children}</Sheet>
    </div>
  );
}

export function Sheet({ children }: { children: ReactNode }) {
  return <div className="page-x grid flex-1 grid-cols-[minmax(0,1fr)] content-start gap-9 rounded-t-3xl bg-white pt-7 pb-28 lg:gap-11 lg:rounded-tr-none lg:pt-9 lg:pb-14">{children}</div>;
}

/** Hai cột trên máy tính, một cột trên điện thoại. */
export function Columns({ children, className = "xl:grid-cols-[1.45fr_1fr]" }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid items-start gap-x-14 gap-y-9 *:min-w-0", className)}>{children}</div>;
}

export function SectionHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1"><h2>{title}</h2>{children}</div>;
}
