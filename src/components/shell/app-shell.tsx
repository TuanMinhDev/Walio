import type { ReactNode } from "react";
import { PushSync } from "@/features/push/push-sync";
import type { CurrentUser } from "@/lib/types";
import { PatternDefs } from "../rosette";
import { PreviewBar } from "../theme/preview-bar";
import { UserProvider } from "../user-provider";
import { AssistantFab } from "./assistant-fab";
import { BirthdayParty } from "./birthday-party";
import { FaceIdPrompt } from "./face-id-prompt";
import { ImpersonationBanner } from "./impersonation-banner";
import { PlanBanner } from "./plan-banner";
import { SideNav } from "./side-nav";
import { TabBar } from "./tab-bar";

export function AppShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  // Admin đang xem app như người dùng này: hiện thanh báo, và tắt nhắc Face ID / chúc sinh nhật để không đụng vào tài khoản của họ.
  const borrowed = !!user.impersonator;
  return (
    <UserProvider user={user}>
      <PatternDefs />
      <SideNav />
      <main className="flex min-h-dvh flex-col md:ml-[88px] xl:ml-64">
        {borrowed && <ImpersonationBanner userName={user.name} adminName={user.impersonator!.name} />}
        <PlanBanner />
        {children}
      </main>
      <TabBar />
      {user.role !== "admin" && (
        <>
          <AssistantFab />
          {!borrowed && <><BirthdayParty /><FaceIdPrompt /></>}
        </>
      )}
      {user.role === "admin" && <PreviewBar />}
      {!borrowed && <PushSync />}
    </UserProvider>
  );
}
