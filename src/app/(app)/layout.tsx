import { AppShell } from "@/components/shell/app-shell";
import { requireUser } from "@/server/auth/guard";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  return <AppShell user={await requireUser()}>{children}</AppShell>;
}
