"use client";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Empty, LoadError, Loading } from "@/components/ui/empty";
import type { CategoryDto, WalletDto } from "@/lib/types";
import { useCategories } from "../../settings/use-categories";
import { useWallets } from "../../wallets/use-wallets";

type Props = { keep?: number[]; children: (data: { wallets: WalletDto[]; categories: CategoryDto[] }) => ReactNode };

/** Tải ví và danh mục trước khi mở form. keep: ví đã cất nhưng đang gắn với giao dịch cần sửa. */
export function FormData({ keep = [], children }: Props) {
  const wallets = useWallets();
  const categories = useCategories();
  const error = wallets.error ?? categories.error;
  if (wallets.data && categories.data) {
    const usable = wallets.data.filter((w) => !w.isArchived || keep.includes(w.id));
    if (usable.length) return children({ wallets: usable, categories: categories.data });
    return <Empty title="Bạn chưa có ví nào đang dùng" text="Cần một ví để biết tiền ra vào từ đâu."><ButtonLink href="/vi">Thêm ví</ButtonLink></Empty>;
  }
  if (error) return <LoadError error={error} onRetry={() => void Promise.all([wallets.refetch(), categories.refetch()])} />;
  return <Loading rows={6} />;
}
