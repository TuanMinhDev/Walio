"use client";
import { AtSign, UserRound } from "lucide-react";
import { useState } from "react";
import { TextButton, TextLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { AuthForm } from "./auth-form";
import { useAuth } from "./use-auth";

/** Đăng ký bằng email, hoặc bằng tên đăng nhập cho người không có email. Sổ của người không có email nằm ở DB chung. */
export function RegisterForm() {
  const { submit, busy, errorOf, formError } = useAuth("/auth/register");
  const [by, setBy] = useState<"email" | "username">("email");
  return (
    <AuthForm title="Tạo tài khoản" action="Đăng ký" busy={busy} error={formError} onSubmit={(form) => submit(form, { by })}
      footer={<>Đã có tài khoản? <TextLink href="/dang-nhap">Đăng nhập</TextLink></>}>
      <Input label="Tên của bạn" name="name" autoComplete="name" error={errorOf("name")} />
      {by === "email" ? (
        <Input key="email" label="Email" name="email" type="email" autoComplete="username" error={errorOf("email")} />
      ) : (
        <Input key="username" label="Tên đăng nhập" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
          hint="Chữ không dấu, số, dấu chấm hoặc gạch dưới. Ví dụ: an.nguyen" error={errorOf("username")} />
      )}
      <TextButton className="-mt-1.5 justify-self-start" onClick={() => setBy(by === "email" ? "username" : "email")}>
        {by === "email" ? <><UserRound aria-hidden />Chưa có email? Đăng ký bằng tên đăng nhập</> : <><AtSign aria-hidden />Dùng email để đăng ký</>}
      </TextButton>
      <Input label="Mật khẩu" name="password" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự" error={errorOf("password")} />
    </AuthForm>
  );
}
