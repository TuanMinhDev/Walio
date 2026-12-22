"use client";
import { AtSign, UserRound } from "lucide-react";
import { useState } from "react";
import { TextButton, TextLink } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/field";
import { AuthForm } from "./auth-form";
import { BIG } from "./login-form";
import { useAuth } from "./use-auth";

/** Đăng ký bằng email, hoặc bằng tên đăng nhập cho người không có email. Sổ của người không có email nằm ở DB chung. */
export function RegisterForm() {
  const { submit, busy, errorOf, formError } = useAuth("/auth/register");
  const [by, setBy] = useState<"email" | "username">("email");
  return (
    <AuthForm sticker="ui-sparkles" title="Tạo tài khoản" subtitle="Mất chưa tới một phút, không tốn phí." action="Đăng ký" busy={busy} error={formError} onSubmit={(form) => submit(form, { by })}
      footer={<>Đã có tài khoản? <TextLink href="/dang-nhap">Đăng nhập</TextLink></>}>
      <Input label="Tên của bạn" name="name" autoComplete="name" className={BIG} error={errorOf("name")} />
      {by === "email" ? (
        <Input key="email" label="Email" name="email" type="email" autoComplete="username" className={BIG} error={errorOf("email")} />
      ) : (
        <Input key="username" label="Tên đăng nhập" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} className={BIG}
          hint="Chữ không dấu, số, dấu chấm hoặc gạch dưới. Ví dụ: an.nguyen" error={errorOf("username")} />
      )}
      <TextButton className="-mt-1.5 justify-self-start" onClick={() => setBy(by === "email" ? "username" : "email")}>
        {by === "email" ? <><UserRound aria-hidden />Chưa có email? Đăng ký bằng tên đăng nhập</> : <><AtSign aria-hidden />Dùng email để đăng ký</>}
      </TextButton>
      <PasswordInput label="Mật khẩu" name="password" className={BIG} autoComplete="new-password" hint="Ít nhất 8 ký tự" error={errorOf("password")} />
    </AuthForm>
  );
}
