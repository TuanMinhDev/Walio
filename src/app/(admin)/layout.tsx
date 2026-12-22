import { AppShell } from "@/components/shell/app-shell";
import { requireAdmin } from "@/server/auth/guard";

export default async function AdminLayout({ children }: LayoutProps<"/">) {
  return <AppShell user={await requireAdmin()}>{children}</AppShell>;
}
