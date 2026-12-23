import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { BackButton } from "./back-button";

type Props = { title: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode };

/** Khung một màn: tiêu đề lớn nằm thẳng trên nền, bên dưới là các thẻ nổi. */
export function Page({ title, subtitle, actions, children }: Props) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="page-x flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-6 md:pt-10">
        <div className="flex min-w-0 items-center gap-3">
          <BackButton />
          <div className="min-w-0">
            <h1>{title}</h1>
            {subtitle && <p className="mt-1 text-[15.5px] text-mut">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </header>
      <Sheet>{children}</Sheet>
    </div>
  );
}

/** Phần nội dung: section và form ngoài cùng tự thành thẻ nổi (xem .sheet trong globals.css). */
export function Sheet({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("sheet page-x grid flex-1 grid-cols-[minmax(0,1fr)] content-start gap-4 pt-5 pb-32 md:gap-5 md:pt-6 md:pb-14", className)}>{children}</div>;
}

/** Hai cột từ tablet ngang trở lên, một cột trên điện thoại. */
export function Columns({ children, className = "lg:grid-cols-[1.45fr_1fr]" }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid items-start gap-4 *:min-w-0 md:gap-5", className)}>{children}</div>;
}

export function SectionHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1"><h2>{title}</h2>{children}</div>;
}

/** Thẻ nổi cho khối không phải section hay form, hoặc nằm ngoài tờ nội dung. */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("card", className)} {...props} />;
}
