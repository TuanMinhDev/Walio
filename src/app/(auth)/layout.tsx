import { redirect } from "next/navigation";
import { AuthArt } from "@/features/auth/auth-art";
import { getCurrentUser } from "@/server/auth/session";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await getCurrentUser()) redirect("/tong-quan");
  return (
    <div className="grid min-h-dvh content-start lg:grid-cols-[1.08fr_1fr] lg:content-stretch lg:p-4">
      <AuthArt />
      <main className="relative z-10 mx-auto -mt-9 w-full max-w-[488px] self-center px-4 pb-10 lg:mt-0 lg:px-6 lg:py-8">{children}</main>
    </div>
  );
}
