import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Mọi trang nằm sau đăng nhập và dữ liệu riêng từng người, nên không bật cacheComponents.
  poweredByHeader: false,
  serverExternalPackages: ["mariadb"],
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
