"use client";
import { UserRoundCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { reloadTo } from "@/lib/reload-to";

/** Admin mở app đúng như người dùng này đang thấy, để kiểm tra. Mở xong tải thẳng sang trang tổng quan của họ. */
export function ImpersonateButton({ id, name }: { id: number; name: string }) {
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const enter = async () => {
    setPending(true);
    try {
      await api.post(`/admin/accounts/${id}/impersonate`);
      reloadTo("/tong-quan");
    } catch (e) {
      setPending(false);
      toast(e instanceof Error ? e.message : `Chưa vào được app của ${name}, thử lại sau.`);
    }
  };
  return (
    <Button variant="ghost" size="sm" disabled={pending} onClick={enter}>
      <UserRoundCheck aria-hidden /> {pending ? "Đang mở…" : "Xem app như người này"}
    </Button>
  );
}
