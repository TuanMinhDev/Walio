"use client";
import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import { api, ApiError } from "@/lib/api";
import { reloadTo } from "@/lib/reload-to";
import { disablePush } from "../push/push-client";
import { markNewUser } from "../tour/tour-store";

/**
 * Vào hoặc ra tài khoản đều tải lại cả trang, để không còn dữ liệu của người trước trong bộ nhớ.
 * Đăng ký xong thì đánh dấu để Tổng quan tự mở lời chào và hướng dẫn.
 */
export function useAuth(path: "/auth/login" | "/auth/register") {
  const running = useRef(false);
  const { mutate, error, isPending, isSuccess } = useMutation({
    mutationFn: (input: Record<string, string>) => api.post(path, input),
    onSuccess: () => {
      if (path === "/auth/register") markNewUser();
      reloadTo("/tong-quan");
    },
    onError: () => {
      running.current = false;
    },
  });
  const field = error instanceof ApiError ? error.field : undefined;
  return {
    /** extra: giá trị không nằm trong ô nhập, ví dụ cách đăng ký. */
    submit: (form: FormData, extra: Record<string, string> = {}) => {
      if (running.current) return;
      running.current = true;
      mutate({ ...Object.fromEntries([...form].map(([k, v]) => [k, String(v)])), ...extra });
    },
    busy: isPending || isSuccess,
    errorOf: (name: string) => (field === name ? error?.message : undefined),
    formError: error && !field ? error.message : undefined,
  };
}

export async function logout() {
  // Máy này thôi nhận thông báo của tài khoản vừa đăng xuất, để người dùng chung trình duyệt không thấy.
  await disablePush().catch(() => undefined);
  await api.post("/auth/logout");
  reloadTo("/dang-nhap");
}
