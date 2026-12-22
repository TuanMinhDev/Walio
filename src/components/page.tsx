import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Rosette } from "./rosette";

type Props = { title: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode };

/** Khung một màn: dải tiêu đề sáng bo góc dưới, nội dung là các thẻ nổi trên nền nhạt. */
export function Page({ title, subtitle, actions, children }: Props) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="page-x top-bg relative isolate flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5 overflow-hidden rounded-b-[28px] py-5 lg:min-h-32 lg:py-8">
        <span aria-hidden className="animate-float pointer-events-none absolute -top-16 right-[12%] -z-10 size-48 rounded-full bg-glow/30 blur-3xl" />
        <Rosette className="-top-[110px] -right-[90px] -z-10 size-[300px] text-rosette opacity-30 lg:-top-[150px] lg:-right-[60px] lg:size-[420px]" />
        <div className="animate-rise min-w-0">
          <h1>{title}</h1>
          {subtitle && <p className="mt-1.5 text-top-mut">{subtitle}</p>}
        </div>
        {actions && <div className="animate-rise relative flex flex-wrap items-center gap-2.5 [animation-delay:60ms]">{actions}</div>}
      </header>
      <Sheet>{children}</Sheet>
    </div>
  );
}

/** Phần nội dung: section và form ngoài cùng tự thành thẻ nổi (xem .sheet trong globals.css). */
export function Sheet({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("sheet page-x grid flex-1 grid-cols-[minmax(0,1fr)] content-start gap-5 pt-5 pb-28 lg:gap-6 lg:pt-7 lg:pb-14", className)}>{children}</div>;
}

/** Hai cột trên máy tính, một cột trên điện thoại. */
export function Columns({ children, className = "xl:grid-cols-[1.45fr_1fr]" }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid items-start gap-5 *:min-w-0 lg:gap-6", className)}>{children}</div>;
}

export function SectionHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1"><h2>{title}</h2>{children}</div>;
}

/** Thẻ nổi cho khối không phải section hay form, hoặc nằm ngoài tờ nội dung. */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("card", className)} {...props} />;
}
