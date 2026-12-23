import type { MetadataRoute } from "next";

/**
 * Cho phép ghim ra màn hình chính như một ứng dụng. scope "/" để mọi trang của web đều mở trong khung ứng dụng:
 * thiếu scope thì iPhone chỉ coi trang lúc ghim là của ứng dụng, sang trang khác lại hiện thanh địa chỉ.
 * start_url "/" tự chuyển tới Tổng quan, trang quản trị hoặc trang đăng nhập tùy người đang đăng nhập.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Quản Lý Chi Tiêu",
    short_name: "Chi Tiêu",
    description: "Ghi thu chi, theo dõi ví và ngân sách cá nhân.",
    lang: "vi",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f3f6fd",
    theme_color: "#f3f6fd",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
