"use client";
import { ShieldAlert } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { reloadTo } from "@/lib/reload-to";

/**
 * Thanh báo luôn hiện khi admin đang "xem app như người dùng", để không quên mình đang thao tác trên tài khoản người khác.
 * Bấm Thoát: đóng phiên mượn, trả lại phiên admin rồi về trang Tài khoản.
 */
export function ImpersonationBanner({ userName, adminName }: { userName: string; adminName: string }) {
  const [pending, setPending] = useState(false);
  const exit = async () => {
    setPending(true);
    try {
      const { back } = await api.delete<{ back: boolean }>("/auth/impersonate");
      reloadTo(back ? "/quan-tri/tai-khoan" : "/dang-nhap");
    } catch {
      reloadTo("/quan-tri/tai-khoan");
    }
  };
  return (
    <div className="sticky top-0 z-40 flex items-center gap-3 bg-amber-500 px-4 py-2.5 text-[14px] text-white shadow-[0_6px_16px_-10px_#00000080]">
      <ShieldAlert aria-hidden className="size-5 shrink-0" />
      <p className="min-w-0 flex-1 leading-snug">
        Đang xem app của <b>{userName}</b> bằng quyền admin ({adminName}). Thay đổi gì sẽ lưu vào tài khoản của họ.
      </p>
      <button
        type="button"
        onClick={exit}
        disabled={pending}
        className="shrink-0 rounded-lg bg-white/25 px-3 py-1.5 font-semibold whitespace-nowrap hover:bg-white/35 disabled:opacity-70"
      >
        {pending ? "Đang thoát…" : "Thoát"}
      </button>
    </div>
  );
}
