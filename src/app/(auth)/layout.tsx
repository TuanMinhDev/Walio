import { redirect } from "next/navigation";
import { AuthArt } from "@/features/auth/auth-art";
import { getCurrentUser } from "@/server/auth/session";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await getCurrentUser()) redirect("/tong-quan");
  return (
    <div className="grid min-h-dvh content-start bg-white lg:grid-cols-[1.2fr_1fr] lg:content-stretch">
      <AuthArt />
      <main className="animate-rise mx-auto w-full max-w-[448px] self-center px-6 py-8">{children}</main>
    </div>
  );
}
