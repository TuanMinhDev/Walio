"use client";
import { useState } from "react";
import { TextLink } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/field";
import type { Gender } from "@/lib/types";
import { AuthForm } from "./auth-form";
import { BIG } from "./login-form";
import { AvatarPicker, GenderPicker, type AvatarChoice } from "./profile-fields";
import { useAuth } from "./use-auth";

/** Hôm nay theo giờ Việt Nam, khi chưa có tài khoản để biết múi giờ. */
const todayVn = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

/** Đăng ký bằng số điện thoại. Ngày sinh để app chúc mừng sinh nhật, giới tính và tuổi để chọn bộ ảnh đại diện hợp. */
export function RegisterForm() {
  const { submit, busy, errorOf, formError } = useAuth("/auth/register");
  const [gender, setGender] = useState<Gender | "">("");
  const [birthday, setBirthday] = useState("");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<AvatarChoice>(null);
  const today = todayVn();
  const extra = { gender, avatar: avatar && "preset" in avatar ? avatar.preset : "", avatarImage: avatar && "image" in avatar ? avatar.image : "" };
  return (
    <AuthForm sticker="ui-sparkles" title="Tạo tài khoản" subtitle="Mất chưa tới một phút, không tốn phí." action="Đăng ký" busy={busy} error={formError} onSubmit={(form) => submit(form, extra)}
      footer={<>Đã có tài khoản? <TextLink href="/dang-nhap">Đăng nhập</TextLink></>}>
      <Input label="Tên của bạn" name="name" autoComplete="name" className={BIG} value={name} onChange={(e) => setName(e.target.value)} error={errorOf("name")} />
      <Input label="Số điện thoại" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0912 345 678" className={BIG} error={errorOf("phone")} />
      <Input label="Email (không bắt buộc)" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} className={BIG} error={errorOf("email")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Ngày sinh" name="birthday" type="date" max={today} min="1900-01-01" className={BIG} value={birthday} onChange={(e) => setBirthday(e.target.value)} hint="App sẽ chúc mừng bạn đúng ngày" error={errorOf("birthday")} />
        <GenderPicker value={gender} onChange={setGender} error={errorOf("gender")} />
      </div>
      <AvatarPicker name={name} birthday={birthday || null} gender={gender || null} today={today} value={avatar} onChange={setAvatar} />
      {errorOf("avatarImage") && <p role="alert" className="-mt-2 text-sm text-danger">{errorOf("avatarImage")}</p>}
      <PasswordInput label="Mật khẩu" name="password" className={BIG} autoComplete="new-password" hint="Ít nhất 8 ký tự" error={errorOf("password")} />
      <PasswordInput label="Nhập lại mật khẩu" name="confirmPassword" className={BIG} autoComplete="new-password" error={errorOf("confirmPassword")} />
    </AuthForm>
  );
}
