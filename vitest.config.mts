import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // Chạy tuần tự từng file: các file dùng chung một DB _test, và luồng đăng ký nay tự lấy DB trong
  // kho cấp tự động, nên hai file chạy song song sẽ giành nhau dòng trong kho. Tuần tự thì mỗi file
  // tự dọn trước khi file sau chạy.
  test: { include: ["tests/**/*.test.ts"], globalSetup: "./tests/setup.ts", setupFiles: ["./tests/env.ts"], testTimeout: 15_000, fileParallelism: false },
});
