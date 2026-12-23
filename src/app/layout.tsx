import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { connection } from "next/server";
import { Providers } from "@/components/providers";
import { DEFAULT_THEME, type ThemeKey } from "@/lib/themes";
import { getThemeSetting } from "@/server/modules/settings/service";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: { default: "Quản Lý Chi Tiêu", template: "%s | Quản Lý Chi Tiêu" },
  description: "Ghi thu chi, theo dõi ví và ngân sách cá nhân.",
  applicationName: "Quản Lý Chi Tiêu",
  // Icon khi ghim ra màn hình chính iPhone: đường dẫn cố định ở gốc web, đúng chỗ iPhone tự tìm khi không đọc được thẻ.
  icons: { apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" } },
  // Ghim ra màn hình chính trên iPhone thì mở như ứng dụng, không có thanh địa chỉ.
  appleWebApp: { capable: true, title: "Chi Tiêu", statusBarStyle: "default" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Màu chỉ là trang trí: DB lỗi thì dùng màu mặc định, trang vẫn mở được. */
async function readTheme(): Promise<ThemeKey> {
  try {
    return (await getThemeSetting()).theme;
  } catch {
    console.error("Không đọc được màu giao diện từ MySQL, tạm dùng màu mặc định.");
    return DEFAULT_THEME;
  }
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await connection();
  const theme = await readTheme();
  return (
    <html lang="vi" data-theme={theme} className={beVietnam.variable} suppressHydrationWarning>
      <body>
        <Providers theme={theme}>{children}</Providers>
      </body>
    </html>
  );
}
