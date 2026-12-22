import { AppShell } from "@/components/shell/app-shell";
import { requireMember } from "@/server/auth/guard";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  return <AppShell user={await requireMember()}>{children}</AppShell>;
}
