"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { useToast } from "@/components/ui/toast";
import { ApiError } from "./api";

type Options<R> = {
  done?: string;
  onDone?: (result: R) => void;
  /** Lưu xong là rời màn: giữ khóa nút tới khi màn đóng, tránh bấm thêm lần nữa trong lúc chuyển trang. */
  leaves?: boolean;
};

/**
 * Gọi API có ghi dữ liệu. Ghi xong thì tải lại mọi số liệu, vì một giao dịch
 * ảnh hưởng cùng lúc tới ví, ngân sách và báo cáo.
 */
export function useAction<I = void, R = unknown>(send: (input: I) => Promise<R>, { done, onDone, leaves }: Options<R> = {}) {
  const queries = useQueryClient();
  const toast = useToast();
  // Nút chỉ khóa sau khi React vẽ lại. Bấm hai lần thật nhanh thì phải chặn ngay ở đây.
  const running = useRef(false);
  const mutation = useMutation<R, Error, I>({
    mutationFn: send,
    onSuccess: async (result) => {
      if (done) toast(done, "success");
      onDone?.(result);
      await queries.invalidateQueries();
    },
    onError: (error) => {
      if (!(error instanceof ApiError && error.field)) toast(error.message, "error");
    },
    onSettled: (_, error) => {
      if (error || !leaves) running.current = false;
    },
  });
  const run = (input: I) => {
    if (running.current) return;
    running.current = true;
    mutation.mutate(input);
  };
  const field = mutation.error instanceof ApiError ? mutation.error.field : undefined;
  return {
    run,
    pending: mutation.isPending || (leaves === true && mutation.isSuccess),
    /** Lỗi của một ô nhập, ví dụ errorOf("email"). */
    errorOf: (name: string) => (field === name ? mutation.error?.message : undefined),
    /** Lỗi gắn với một ô (không hiện thông báo nổi): màn không có ô đó thì hiện câu này cho người dùng thấy. */
    fieldError: field ? mutation.error?.message : undefined,
    reset: mutation.reset,
  };
}
