"use client";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Sticker } from "@/components/sticker";
import { Button } from "@/components/ui/button";

type Props = { sticker: string; title: string; subtitle: string; action: string; busy: boolean; error?: string; onSubmit: (form: FormData) => void; children: ReactNode; footer: ReactNode; extra?: ReactNode };

/** Thẻ chứa form đăng nhập hoặc đăng ký: hình dán, tiêu đề, các ô nhập, lỗi chung, nút gửi và dòng chuyển màn. */
/** extra: nằm ngay dưới nút gửi, ví dụ nút đăng nhập bằng khuôn mặt. */
export function AuthForm({ sticker, title, subtitle, action, busy, error, onSubmit, children, footer, extra }: Props) {
  return (
    <motion.form
      noValidate
      initial={{ opacity: 0, y: 28, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 24 }}
      className="grid gap-4 rounded-[30px] bg-white p-6 shadow-[0_1px_2px_#0f172a0a,0_28px_60px_-28px_#0f172a45] ring-1 ring-line/50 sm:p-8 lg:gap-[18px]"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget));
      }}
    >
      <div className="mb-1 flex items-center gap-4">
        <motion.span aria-hidden initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.25 }}
          className="grid size-[60px] shrink-0 place-items-center rounded-[20px] bg-tint">
          <Sticker name={sticker} size={40} />
        </motion.span>
        <div className="min-w-0">
          <h1 className="text-[26px] md:text-[30px]">{title}</h1>
          <p className="mt-0.5 text-[15px] text-mut">{subtitle}</p>
        </div>
      </div>
      {children}
      {error && <p role="alert" className="rounded-2xl bg-danger-bg px-4 py-3 text-[15px] text-danger">{error}</p>}
      <Button type="submit" disabled={busy} className="group mt-1 min-h-[54px] rounded-2xl text-[17px]">
        {busy ? "Đang xử lý…" : <>{action}<ArrowRight aria-hidden className="transition-transform group-hover:translate-x-1" /></>}
      </Button>
      {extra}
      <p className="border-t border-line/70 pt-4 text-center text-[15px] text-mut">{footer}</p>
    </motion.form>
  );
}
