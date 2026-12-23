"use client";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { useToday, useUser } from "@/components/user-provider";
import { AvatarPicker, GenderPicker, type AvatarChoice } from "@/features/auth/profile-fields";
import { useSmartStatus } from "@/features/smart-entry/use-smart-status";
import { api } from "@/lib/api";
import { avatarSrc, isAvatarId, UPLOAD_PREFIX } from "@/lib/profile";
import type { Gender } from "@/lib/types";
import { useAction } from "@/lib/use-action";

/** Ảnh đại diện lưu ngay khi chọn, không cần bấm Lưu. */
function AvatarSection() {
  const user = useUser();
  const today = useToday();
  const router = useRouter();
  const [choice, setChoice] = useState<AvatarChoice>(null);
  const save = useAction((next: AvatarChoice) => api.put("/auth/avatar", next ?? { preset: "auto" }), { done: "Đã đổi ảnh đại diện", onDone: () => router.refresh() });
  const uploaded = user.avatar?.startsWith(UPLOAD_PREFIX) ? avatarSrc(user, today) : null;
  return (
    <div className="grid gap-2">
      <AvatarPicker name={user.name} birthday={user.birthday} gender={user.gender} today={today} current={uploaded ?? avatarSrc(user, today)} busy={save.pending}
        value={choice ?? (user.avatar && isAvatarId(user.avatar) ? { preset: user.avatar } : null)}
        onChange={(next) => { setChoice(next); save.run(next); }} />
      {user.avatar && (
        <button type="button" disabled={save.pending} onClick={() => { setChoice(null); save.run(null); }} className="justify-self-start text-[14.5px] font-semibold text-primary hover:underline disabled:opacity-60">
          Để app tự chọn theo tuổi và giới tính
        </button>
      )}
    </div>
  );
}

/** showStore: hiện dòng nơi lưu sổ. Admin không có sổ nên tắt đi. */
export function ProfileForm({ showStore = true }: { showStore?: boolean }) {
  const user = useUser();
  const router = useRouter();
  const today = useToday();
  const [form, setForm] = useState({ name: user.name, phone: user.phone ?? "", email: user.email ?? "", birthday: user.birthday ?? "" });
  const [gender, setGender] = useState<Gender | "">(user.gender ?? "");
  const status = useSmartStatus(showStore);
  const save = useAction(() => api.patch("/auth/me", { ...form, gender }), { done: "Đã lưu hồ sơ", onDone: () => router.refresh() });
  const field = (key: keyof typeof form) => ({ value: form[key], onChange: (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }), error: save.errorOf(key) });
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <h2>Hồ sơ</h2>
      <AvatarSection />
      <Input label="Tên của bạn" maxLength={100} autoComplete="name" {...field("name")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Số điện thoại" type="tel" inputMode="tel" autoComplete="tel" {...field("phone")} />
        <Input label="Email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} {...field("email")} />
        <Input label="Ngày sinh" type="date" max={today} min="1900-01-01" {...field("birthday")} />
        <GenderPicker value={gender} onChange={setGender} error={save.errorOf("gender")} />
      </div>
      <Button type="submit" variant="ghost" className="justify-self-start" disabled={save.pending || !form.name.trim()}>{save.pending ? "Đang lưu…" : "Lưu hồ sơ"}</Button>
      <dl className="text-[15px]">
        {user.username && <div className="flex justify-between border-t border-line py-2.5"><dt className="text-mut">Tên đăng nhập</dt><dd className="font-medium">{user.username}</dd></div>}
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
