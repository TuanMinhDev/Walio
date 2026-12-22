"use client";
import { TextLink } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/field";
import { AuthForm } from "./auth-form";
import { useAuth } from "./use-auth";

/** Ô nhập ở màn đăng nhập cao và tròn hơn ô thường. */
export const BIG = "h-[52px]! rounded-2xl!";

export function LoginForm() {
  const { submit, busy, errorOf, formError } = useAuth("/auth/login");
  return (
    <AuthForm sticker="ui-key" title="Đăng nhập" subtitle="Mừng bạn quay lại sổ của mình." action="Đăng nhập" busy={busy} error={formError} onSubmit={(form) => submit(form)}
      footer={<>Chưa có tài khoản? <TextLink href="/dang-ky">Đăng ký</TextLink></>}>
      <Input label="Email hoặc tên đăng nhập" name="account" autoComplete="username" autoCapitalize="none" spellCheck={false} className={BIG} error={errorOf("account")} />
      <PasswordInput label="Mật khẩu" name="password" className={BIG} autoComplete="current-password" error={errorOf("password")} />
    </AuthForm>
  );
}
