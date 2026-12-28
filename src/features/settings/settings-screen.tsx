"use client";
import { Download, FileJson, LogOut } from "lucide-react";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { useUser } from "@/components/user-provider";
import { logout } from "../auth/use-auth";
import { PushSection } from "../push/push-section";
import { CategoryManager } from "./category-manager";
import { DownloadLink } from "./download-link";
import { FaceIdSection } from "./face-id-section";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";

export function SettingsScreen() {
  const user = useUser();
  return (
    <Page title="Cài đặt" subtitle={user.phone ?? user.email ?? user.username} actions={<Button variant="light" onClick={logout}><LogOut aria-hidden />Đăng xuất</Button>}>
      <div className="grid items-start gap-5 *:min-w-0 lg:gap-6 xl:grid-cols-2">
        <div className="grid gap-5 lg:gap-6">
          <ProfileForm />
          <PasswordForm />
          <FaceIdSection />
          <PushSection />
          <section>
            <h2>Dữ liệu</h2>
            <p className="mt-1 text-[14.5px] text-mut">Tệp CSV mở được bằng Excel. Bản sao lưu gồm ví, danh mục, giao dịch và ngân sách.</p>
            <div className="mt-3.5 flex flex-wrap gap-2.5">
              <DownloadLink format="csv" variant="ghost"><Download aria-hidden />Tải CSV</DownloadLink>
              <DownloadLink format="json" variant="ghost"><FileJson aria-hidden />Tải bản sao lưu</DownloadLink>
            </div>
          </section>
        </div>
        <CategoryManager />
      </div>
    </Page>
  );
}
