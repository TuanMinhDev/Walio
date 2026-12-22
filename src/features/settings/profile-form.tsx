"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { useUser } from "@/components/user-provider";
import { useSmartStatus } from "@/features/smart-entry/use-smart-status";
import { api } from "@/lib/api";
import { useAction } from "@/lib/use-action";

/** showStore: hiện dòng nơi lưu sổ. Admin không có sổ nên tắt đi. */
export function ProfileForm({ showStore = true }: { showStore?: boolean }) {
  const user = useUser();
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const status = useSmartStatus(showStore);
  const save = useAction(() => api.patch("/auth/me", { name }), { done: "Đã lưu tên", onDone: () => router.refresh() });
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <h2>Tài khoản</h2>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2.5">
        <Input label="Tên của bạn" value={name} maxLength={100} autoComplete="name" onChange={(e) => setName(e.target.value)} error={save.errorOf("name")} />
        <Button type="submit" variant="ghost" className="mt-7" disabled={save.pending || name.trim() === user.name}>Lưu tên</Button>
      </div>
      <dl className="text-[15px]">
        <div className="flex justify-between border-t border-line py-2.5"><dt className="text-mut">Tiền tệ</dt><dd className="font-medium">{user.currency}, đồng</dd></div>
        <div className="flex justify-between border-t border-line py-2.5"><dt className="text-mut">Múi giờ</dt><dd className="font-medium">{user.timezone}</dd></div>
        {showStore && (
          <div className="flex justify-between gap-4 border-t border-line py-2.5">
            <dt className="shrink-0 text-mut">Nơi lưu sổ</dt>
            <dd className="text-right font-medium">{status.data ? (status.data.ownStore ? "Kho riêng do admin gán" : "Kho chung của ứng dụng") : "…"}</dd>
          </div>
        )}
      </dl>
    </form>
  );
}
