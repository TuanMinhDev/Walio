import { redirect } from "next/navigation";
import { AuthArt } from "@/features/auth/auth-art";
import { getCurrentUser } from "@/server/auth/session";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await getCurrentUser()) redirect("/tong-quan");
  return (
    <div className="grid lg:min-h-dvh lg:grid-cols-[1.2fr_1fr]">
      <AuthArt />
      <main className="mx-auto w-full max-w-[448px] self-center px-6 py-8">{children}</main>
    </div>
  );
}
