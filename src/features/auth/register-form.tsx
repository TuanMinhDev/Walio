"use client";
import { TextLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { AuthForm } from "./auth-form";
import { useAuth } from "./use-auth";

export function RegisterForm() {
  const { submit, busy, errorOf, formError } = useAuth("/auth/register");
  return (
    <AuthForm title="Tạo tài khoản" action="Đăng ký" busy={busy} error={formError} onSubmit={submit}
      footer={<>Đã có tài khoản? <TextLink href="/dang-nhap">Đăng nhập</TextLink></>}>
      <Input label="Tên của bạn" name="name" autoComplete="name" error={errorOf("name")} />
      <Input label="Email" name="email" type="email" autoComplete="username" error={errorOf("email")} />
      <Input label="Mật khẩu" name="password" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự" error={errorOf("password")} />
    </AuthForm>
  );
}
