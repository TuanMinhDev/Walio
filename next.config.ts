import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Mọi trang nằm sau đăng nhập và dữ liệu riêng từng người, nên không bật cacheComponents.
  poweredByHeader: false,
  serverExternalPackages: ["mariadb"],
  // Kho riêng của từng tài khoản được dựng bảng lúc chạy bằng các file migration, nên phải mang theo khi deploy.
  outputFileTracingIncludes: { "/api/**/*": ["./prisma/migrations/**/*.sql"] },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
