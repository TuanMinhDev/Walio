import { loadEnvConfig } from "@next/env";

/** Đọc .env đúng cách Next.js đọc, để script và app luôn hiểu giống nhau. */
loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production", { info: () => {}, error: console.error });
