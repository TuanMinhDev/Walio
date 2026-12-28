"use client";
import { MessageCircle, ScanFace } from "lucide-react";
import { useEffect, useState } from "react";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button, TextButton, TextLink } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/field";
import { Sticker } from "@/components/sticker";
import { reloadTo } from "@/lib/reload-to";
import { SUPPORT_ZALO_LINK, SUPPORT_ZALO_TEXT } from "@/lib/support";
import { AuthForm } from "./auth-form";
import { canUseFaceId, ENABLED_KEY, faceIdName, isCancelled, loginWithFaceId } from "./face-id";
import { useAuth } from "./use-auth";

/** Ô nhập ở màn đăng nhập cao và tròn hơn ô thường. */
export const BIG = "h-[52px]! rounded-2xl!";

/** Quên mật khẩu: nhắn Zalo cho quản trị, quản trị đặt mật khẩu mới ở màn Tài khoản. */
function ForgotSheet({ onClose }: { onClose: () => void }) {
  return (
    <ActionSheet title="Quên mật khẩu" onClose={onClose}
      footer={<div className="grid gap-2.5 sm:grid-cols-2">
        <a href={SUPPORT_ZALO_LINK} target="_blank" rel="noreferrer" className="accent-bg inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold text-white"><MessageCircle aria-hidden className="size-5" />Nhắn Zalo</a>
        <Button variant="light" onClick={onClose}>Đã hiểu</Button>
      </div>}>
      <div className="grid justify-items-center gap-3 py-2 text-center">
        <Sticker name="ui-key" size={64} />
        <p className="max-w-[24em] text-[16px] leading-relaxed">
          Vui lòng nhắn tới số Zalo <b className="tabular whitespace-nowrap">{SUPPORT_ZALO_TEXT}</b> để lấy lại mật khẩu nhé.
        </p>
        <p className="text-[14.5px] text-mut">Nhớ gửi kèm số điện thoại bạn dùng để đăng ký.</p>
      </div>
    </ActionSheet>
  );
}

/** Nút đăng nhập bằng khuôn mặt. Chỉ hiện trên máy có Face ID, Touch ID hoặc vân tay; máy đã bật thì nút nổi bật hơn. */
function FaceIdLogin() {
  const [name, setName] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void canUseFaceId().then((ok) => {
      if (!ok) return;
      setName(faceIdName());
      setEnabled(localStorage.getItem(ENABLED_KEY) === "1");
    });
  }, []);
  if (!name) return null;
  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await loginWithFaceId();
      reloadTo("/tong-quan");
    } catch (e) {
      setBusy(false);
      if (!isCancelled(e)) setError(e instanceof Error ? e.message : "Chưa đăng nhập được, bạn thử lại nhé");
    }
  };
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-3 text-[13.5px] text-mut before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">hoặc</div>
      <Button variant={enabled ? "primary" : "light"} disabled={busy} onClick={run} className="min-h-[52px] rounded-2xl text-[16px]">
        <ScanFace aria-hidden className="size-[22px]" />{busy ? "Đang quét…" : `Đăng nhập bằng ${name}`}
      </Button>
      {error && <p role="alert" className="text-center text-sm text-danger">{error}</p>}
    </div>
  );
}

export function LoginForm() {
  const { submit, busy, errorOf, formError } = useAuth("/auth/login");
  const [forgot, setForgot] = useState(false);
  return (
    <>
      <AuthForm sticker="ui-key" title="Đăng nhập" subtitle="Mừng bạn quay lại sổ của mình." action="Đăng nhập" busy={busy} error={formError} onSubmit={(form) => submit(form)}
        footer={<>Chưa có tài khoản? <TextLink href="/dang-ky">Đăng ký</TextLink><span aria-hidden className="mx-1.5">·</span><TextLink href="/bang-gia">Xem bảng giá</TextLink></>} extra={<FaceIdLogin />}>
        <Input label="Số điện thoại hoặc email" name="account" autoComplete="username" autoCapitalize="none" spellCheck={false} className={BIG} error={errorOf("account")} />
        <PasswordInput label="Mật khẩu" name="password" className={BIG} autoComplete="current-password" error={errorOf("password")} />
        <TextButton className="-mt-1.5 justify-self-end" onClick={() => setForgot(true)}>Quên mật khẩu?</TextButton>
      </AuthForm>
      {forgot && <ForgotSheet onClose={() => setForgot(false)} />}
    </>
  );
}
