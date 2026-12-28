"use client";
import { LogOut } from "lucide-react";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { useUser } from "@/components/user-provider";
import { logout } from "../auth/use-auth";
import { PushSection } from "../push/push-section";
import { FaceIdSection } from "../settings/face-id-section";
import { PasswordForm } from "../settings/password-form";
import { ProfileForm } from "../settings/profile-form";

/** Cài đặt của tài khoản quản trị: hồ sơ, mật khẩu, đăng nhập bằng khuôn mặt và đăng xuất, vì admin không có sổ thu chi. */
export function AdminSettingsScreen() {
  const user = useUser();
  return (
    <Page title="Cài đặt" subtitle={`${user.phone ?? user.email ?? user.username} · quản trị hệ thống`} actions={<Button variant="light" onClick={logout}><LogOut aria-hidden />Đăng xuất</Button>}>
      <div className="grid items-start gap-5 *:min-w-0 lg:gap-6 xl:grid-cols-2">
        <ProfileForm showStore={false} />
        <div className="grid gap-5 lg:gap-6"><PasswordForm /><FaceIdSection /><PushSection /></div>
      </div>
    </Page>
  );
}
