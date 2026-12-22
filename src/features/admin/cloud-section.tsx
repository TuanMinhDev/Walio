"use client";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Tag } from "@/components/ui/tag";
import { api } from "@/lib/api";
import type { CloudSetting } from "@/lib/types";
import { useAction } from "@/lib/use-action";

/** Ba ô Cloudinary dùng chung cho Cloudinary chung và Cloudinary riêng của từng kho. */
export function CloudFields({ value, onChange, hasSecret, errorOf }: {
  value: { cloudName: string; apiKey: string; apiSecret: string };
  onChange: (v: { cloudName: string; apiKey: string; apiSecret: string }) => void;
  hasSecret: boolean;
  errorOf: (field: string) => string | undefined;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Input label="Cloud name" value={value.cloudName} spellCheck={false} autoComplete="off" onChange={(e) => onChange({ ...value, cloudName: e.target.value })} error={errorOf("cloudName")} />
      <Input label="API key" value={value.apiKey} inputMode="numeric" autoComplete="off" onChange={(e) => onChange({ ...value, apiKey: e.target.value })} error={errorOf("apiKey") ?? errorOf("cloudKey")} />
      <Input label="API secret" type="password" autoComplete="off" value={value.apiSecret} placeholder={hasSecret ? "Đã lưu, để trống nếu giữ nguyên" : ""}
        onChange={(e) => onChange({ ...value, apiSecret: e.target.value })} error={errorOf("apiSecret") ?? errorOf("cloudSecret")} />
    </div>
  );
}

function CloudForm({ setting }: { setting: CloudSetting }) {
  const [value, setValue] = useState({ cloudName: setting?.cloudName ?? "", apiKey: setting?.apiKey ?? "", apiSecret: "" });
  const save = useAction(() => api.put("/admin/cloudinary", value), { done: "Đã lưu Cloudinary chung" });
  const remove = useAction(() => api.delete("/admin/cloudinary"), { done: "Đã bỏ Cloudinary chung" });
  return (
    <form noValidate data-plain className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <CloudFields value={value} onChange={setValue} hasSecret={!!setting?.hasSecret} errorOf={save.errorOf} />
      <p className="text-[14px] text-mut">Lấy ở cloudinary.com, mục Settings, API Keys. App kiểm thử với Cloudinary rồi mới lưu.</p>
      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" disabled={save.pending}>{save.pending ? "Đang kiểm…" : "Kiểm và lưu"}</Button>
        {setting && <Button variant="dangerGhost" disabled={remove.pending} onClick={() => remove.run()}>Bỏ Cloudinary chung</Button>}
      </div>
    </form>
  );
}

/** Cloudinary chung: nơi lưu ảnh hóa đơn của người dùng ở kho chung, và của kho riêng chưa có Cloudinary. */
export function CloudSection() {
  const setting = useQuery({ queryKey: ["cloud-setting"], queryFn: async () => (await api.get<{ setting: CloudSetting }>("/admin/cloudinary")).setting });
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>Cloudinary chung</h2>
        {setting.isSuccess && (setting.data ? <Tag tone="good">Đang dùng {setting.data.cloudName}</Tag> : <Tag tone="mut">Chưa có</Tag>)}
      </div>
      <p className="mt-1 text-[14.5px] text-mut">
        Lưu ảnh hóa đơn của người dùng ở kho chung, và của kho riêng chưa có Cloudinary riêng. Chưa có thì giao dịch vẫn lưu được, chỉ không kèm ảnh.
      </p>
      {setting.isSuccess ? <CloudForm key={setting.data?.cloudName ?? "none"} setting={setting.data} /> : <p className="mt-3 text-mut">{setting.error?.message ?? "Đang tải…"}</p>}
    </section>
  );
}
