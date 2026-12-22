import { execFileSync } from "node:child_process";
import "./env";

export default function setup() {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test")) throw new Error("Test chỉ được chạy trên database có đuôi _test");
  const run = (...args: string[]) => execFileSync("npx", args, { stdio: "pipe", env: process.env });
  run("tsx", "scripts/create-db.ts");
  run("prisma", "migrate", "deploy");
}
