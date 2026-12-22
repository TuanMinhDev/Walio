"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { api } from "@/lib/api";
import { useAction } from "@/lib/use-action";

const EMPTY = { currentPassword: "", newPassword: "" };

export function PasswordForm() {
  const [form, setForm] = useState(EMPTY);
  const save = useAction(() => api.post("/auth/password", form), { done: "Đã đổi mật khẩu. Các thiết bị khác đã đăng xuất.", onDone: () => setForm(EMPTY) });
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <h2>Đổi mật khẩu</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Mật khẩu hiện tại" type="password" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} error={save.errorOf("currentPassword")} />
        <Input label="Mật khẩu mới" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} error={save.errorOf("newPassword")} />
      </div>
      <Button type="submit" variant="ghost" className="justify-self-start" disabled={save.pending || !form.currentPassword || !form.newPassword}>Đổi mật khẩu</Button>
    </form>
  );
}
