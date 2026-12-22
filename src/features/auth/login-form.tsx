"use client";
import { TextLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { AuthForm } from "./auth-form";
import { useAuth } from "./use-auth";

export function LoginForm() {
  const { submit, busy, errorOf, formError } = useAuth("/auth/login");
  return (
    <AuthForm title="Đăng nhập" action="Đăng nhập" busy={busy} error={formError} onSubmit={(form) => submit(form)}
      footer={<>Chưa có tài khoản? <TextLink href="/dang-ky">Đăng ký</TextLink></>}>
      <Input label="Email hoặc tên đăng nhập" name="account" autoComplete="username" autoCapitalize="none" spellCheck={false} error={errorOf("account")} />
      <Input label="Mật khẩu" name="password" type="password" autoComplete="current-password" error={errorOf("password")} />
    </AuthForm>
  );
}
