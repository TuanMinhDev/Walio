import type { ReactNode } from "react";
import type { CurrentUser } from "@/lib/types";
import { PatternDefs } from "../rosette";
import { PreviewBar } from "../theme/preview-bar";
import { UserProvider } from "../user-provider";
import { AssistantFab } from "./assistant-fab";
import { BirthdayParty } from "./birthday-party";
import { FaceIdPrompt } from "./face-id-prompt";
import { SideNav } from "./side-nav";
import { TabBar } from "./tab-bar";

export function AppShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return (
    <UserProvider user={user}>
      <PatternDefs />
      <SideNav />
      <main className="flex min-h-dvh flex-col md:ml-[88px] xl:ml-64">{children}</main>
      <TabBar />
      {user.role !== "admin" && <><AssistantFab /><BirthdayParty /><FaceIdPrompt /></>}
      {user.role === "admin" && <PreviewBar />}
    </UserProvider>
  );
}
