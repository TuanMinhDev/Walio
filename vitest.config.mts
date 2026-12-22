import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { include: ["tests/**/*.test.ts"], globalSetup: "./tests/setup.ts", setupFiles: ["./tests/env.ts"], testTimeout: 15_000 },
});
