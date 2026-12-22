"use client";
import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import { api, ApiError } from "@/lib/api";
import { reloadTo } from "@/lib/reload-to";

/** Vào hoặc ra tài khoản đều tải lại cả trang, để không còn dữ liệu của người trước trong bộ nhớ. */
export function useAuth(path: "/auth/login" | "/auth/register") {
  const running = useRef(false);
  const { mutate, error, isPending, isSuccess } = useMutation({
    mutationFn: (input: Record<string, string>) => api.post(path, input),
    onSuccess: () => reloadTo("/tong-quan"),
    onError: () => {
      running.current = false;
    },
  });
  const field = error instanceof ApiError ? error.field : undefined;
  return {
    submit: (form: FormData) => {
      if (running.current) return;
      running.current = true;
      mutate(Object.fromEntries([...form].map(([k, v]) => [k, String(v)])));
    },
    busy: isPending || isSuccess,
    errorOf: (name: string) => (field === name ? error?.message : undefined),
    formError: error && !field ? error.message : undefined,
  };
}

export async function logout() {
  await api.post("/auth/logout");
  reloadTo("/dang-nhap");
}
